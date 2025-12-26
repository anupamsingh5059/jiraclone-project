"use client";

import { CKEditor } from "@ckeditor/ckeditor5-react";
import ClassicEditor from "@ckeditor/ckeditor5-build-classic";
import { useEffect, useRef } from "react";
import PropTypes from "prop-types";
import { uploadApi } from "@/redux/api/upload-api";

export default function CKEditorComponent({ value = "", onChange, projectId }) {
  const editorRef = useRef(null);
  // Cleanup editor on unmount
  useEffect(() => {
    return () => {
      if (editorRef.current) {
        try {
          editorRef.current.destroy();
        } catch (error) {
          console.error("Error destroying editor:", error);
        }
        editorRef.current = null;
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
    <CKEditor
      editor={ClassicEditor}
      data={value}
      onReady={(editor) => {
        editorRef.current = editor;

        // Custom upload adapter using Redux API
        // This ensures images are uploaded via Redux and appear in the editor
        const fileRepository = editor.plugins.get("FileRepository");
        if (fileRepository) {
          fileRepository.createUploadAdapter = createUploadAdapter;
          console.log("Custom upload adapter configured");
        } else {
          console.warn(
            "FileRepository plugin not available - image upload may not work"
          );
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
  );
}

// @ts-expect-error - PropTypes are for runtime validation, not TypeScript types
CKEditorComponent.propTypes = {
  value: PropTypes.string,
  onChange: PropTypes.func,
  projectId: PropTypes.string,
};