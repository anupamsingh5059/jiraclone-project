"use client";

import { CKEditor } from "@ckeditor/ckeditor5-react";
import ClassicEditor from "@ckeditor/ckeditor5-build-classic";
import { useEffect, useRef } from "react";
import PropTypes from "prop-types";
import { uploadApi } from "@/redux/api/upload-api";

export default function CKEditorComponent({ value = "", onChange, projectId }) {
  const editorRef = useRef(null);
  const isUnmountingRef = useRef(false);
  
  // Cleanup editor on unmount
  useEffect(() => {
    isUnmountingRef.current = false;
    return () => {
      isUnmountingRef.current = true;
      if (editorRef.current) {
        try {
          const editor = editorRef.current;
          // Check if editor exists and has necessary properties
          if (editor && typeof editor.destroy === 'function') {
            // Check if editor UI and view exist with valid DOM element
            const element = editor.ui?.view?.element;
            const hasValidElement = element && 
                                   element.parentNode &&
                                   document.body.contains(element);
            
            if (hasValidElement) {
              try {
                // Only destroy if element is still in DOM
                editor.destroy();
              } catch (destroyError) {
                // Silently ignore - DOM might be partially removed
              }
            } else {
              // Element is already removed from DOM, skip destroy to avoid errors
              // The watchdog will handle cleanup, but we prevent our code from causing errors
              try {
                // Just mark as destroyed without calling destroy()
                if (editor.state && editor.state !== 'destroyed') {
                  // Don't try to destroy - let watchdog handle it
                  editorRef.current = null;
                  return;
                }
              } catch (e) {
                // Ignore
              }
            }
          }
        } catch (error) {
          // Silently ignore errors during cleanup
          if (process.env.NODE_ENV === 'development') {
            console.warn("CKEditor cleanup warning:", error.message);
          }
        } finally {
          editorRef.current = null;
        }
      }
    };
  }, []);

  // Create upload adapter function
  const createUploadAdapter = (loader) => {
    return {
      upload: async () => {
        try {
          const file = await loader.file;
          console.log("Uploading image via Redux:", file.name);

          const response = await uploadApi.uploadFile(file, projectId);
          console.log("Upload successful:", response);

          const imageUrl = response?.url;
          if (!imageUrl) {
            throw new Error("No URL returned from upload");
          }

          // Return the URL - CKEditor will automatically insert the image
          return {
            default: imageUrl,
          };
        } catch (error) {
          console.error("Upload failed:", error);
          throw error;
        }
      },
      abort: () => {
        console.log("Upload aborted");
      },
    };
  };

  return (
    <div>
      <CKEditor
        editor={ClassicEditor}
        data={value}
        onReady={(editor) => {
          if (isUnmountingRef.current) {
            try {
              if (editor && typeof editor.destroy === 'function') {
                editor.destroy();
              }
            } catch (e) {
              // Ignore destroy errors
            }
            return;
          }
          editorRef.current = editor;

        // Custom upload adapter using Redux API
        // This ensures images are uploaded via Redux and appear in the editor
        try {
          const fileRepository = editor.plugins.get("FileRepository");
          if (fileRepository) {
            fileRepository.createUploadAdapter = createUploadAdapter;
            if (process.env.NODE_ENV === 'development') {
              console.log("Custom upload adapter configured");
            }
          } else {
            if (process.env.NODE_ENV === 'development') {
              console.warn(
                "FileRepository plugin not available - image upload may not work"
              );
            }
          }
        } catch (error) {
          if (process.env.NODE_ENV === 'development') {
            console.warn("Error setting up upload adapter:", error);
          }
        }
      }}
      onError={(error, { willEditorRestart }) => {
        // Handle editor errors gracefully
        if (process.env.NODE_ENV === 'development') {
          console.warn("CKEditor error:", error);
        }
        if (willEditorRestart) {
          editorRef.current = null;
        }
      }}
      onChange={(event, editor) => {
        const data = editor.getData();
        onChange?.(data);
      }}
      config={{
        placeholder: "Type or paste your content here...",
        toolbar: [
          "heading",
          "|",
          "bold",
          "italic",
          "underline",
          "link",
          "|",
          "bulletedList",
          "numberedList",
          "todoList",
          "|",
          "imageUpload",
          "insertTable",
          "blockQuote",
          "|",
          "undo",
          "redo",
        ],
        image: {
          toolbar: [
            "imageTextAlternative",
            "toggleImageCaption",
            "|",
            "imageStyle:inline",
            "imageStyle:block",
            "imageStyle:side",
          ],
        },
        // Removed simpleUpload config since we're using custom upload adapter
      }}
      />
    </div>
  );
}

// @ts-expect-error - PropTypes are for runtime validation, not TypeScript types
CKEditorComponent.propTypes = {
  value: PropTypes.string,
  onChange: PropTypes.func,
  projectId: PropTypes.string,
};