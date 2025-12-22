"use client";

import PropTypes from "prop-types";
import { useMemo } from "react";
import CKEditor from "@/lib/ckeditor-shared";

/* -------------------------------------------------------------------------- */
/*                           Image Upload Adapter                              */
/* -------------------------------------------------------------------------- */

class ImageUploadAdapter {
  constructor(loader) {
    this.loader = loader;
  }

  async upload() {
    const file = await this.loader.file;

    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/uploads/editor`,
      {
        method: "POST",
        body: formData,
      }
    );

    if (!response.ok) {
      throw new Error("Image upload failed");
    }

    const data = await response.json();

    return {
      default: data.url, // must be an absolute URL
    };
  }

  abort() {
    // Required by the interface
  }
}

// Combined Upload Plugin that handles both images and files
const UploadPlugin = (editor) => {
  try {
    const fileRepository = editor.plugins.get("FileRepository");
    if (fileRepository) {
      fileRepository.createUploadAdapter = (loader) => {
        return loader.file.then((file) => {
          if (file.type.startsWith("image/")) {
            // Use ImageUploadAdapter for images
            return new ImageUploadAdapter(loader);
          } else {
            // Use FileUploadAdapter for other files
            return new FileUploadAdapter(loader, editor);
          }
        });
      };
    }
  } catch (error) {
    console.warn("UploadPlugin initialization failed:", error);
  }
};

/* -------------------------------------------------------------------------- */
/*                           File Upload Adapter                              */
/* -------------------------------------------------------------------------- */

class FileUploadAdapter {
  constructor(loader, editor) {
    this.loader = loader;
    this.editor = editor;
  }

  async upload() {
    const file = await this.loader.file;

    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/uploads/editor`,
      {
        method: "POST",
        body: formData,
      }
    );

    if (!response.ok) {
      throw new Error("File upload failed");
    }

    const data = await response.json();

    // Insert file link into editor using LinkCommand
    const linkCommand = this.editor.commands.get("link");
    const linkText = data.filename || file.name || "Download file";
    
    // Insert text first, then apply link
    this.editor.model.change((writer) => {
      const selection = this.editor.model.document.selection;
      const insertPosition = selection.getFirstPosition();
      
      // Insert the link text
      writer.insertText(linkText, insertPosition);
      
      // Select the inserted text
      const range = writer.createRange(
        insertPosition,
        insertPosition.getShiftedBy(linkText.length)
      );
      writer.setSelection(range);
    });

    // Apply link to selected text
    linkCommand.execute(data.url);
    
    // Move cursor after the link
    this.editor.model.change((writer) => {
      const selection = this.editor.model.document.selection;
      const position = selection.getFirstPosition();
      writer.setSelection(position.getShiftedBy(1));
      writer.insertText(" ", position.getShiftedBy(1));
    });

    return {
      default: data.url,
    };
  }

  abort() {
    // Required by the interface
  }
}


const TextEditor = ({
  value,
  onChange,
  users = [],
  placeholder = "Write something...",
  minHeight = 200,
}) => {
  const editorConfig = useMemo(
    () => {
      const config = {
        toolbar: [
          "heading",
          "|",
          "bold",
          "italic",
          "link",
          "|",
          "bulletedList",
          "numberedList",
          "|",
          "imageUpload",
          "fileUpload",
          "|",
          "blockQuote",
          "insertTable",
          "|",
          "undo",
          "redo",
        ],
        heading: {
          options: [
            { model: "paragraph", title: "Paragraph", class: "ck-heading_paragraph" },
            { model: "heading1", view: "h1", title: "Heading 1", class: "ck-heading_heading1" },
            { model: "heading2", view: "h2", title: "Heading 2", class: "ck-heading_heading2" },
            { model: "heading3", view: "h3", title: "Heading 3", class: "ck-heading_heading3" },
          ],
        },
        table: {
          contentToolbar: ["tableColumn", "tableRow", "mergeTableCells"],
        },
        placeholder,
        extraPlugins: [UploadPlugin],
        // Configure link plugin to open links in new tab
        link: {
          decorators: {
            openInNewTab: {
              mode: "automatic",
              callback: (url) => {
                // Automatically add target="_blank" to external links
                try {
                  const urlObj = new URL(url, globalThis.location?.origin || "http://localhost");
                  return urlObj.origin !== (globalThis.location?.origin || "http://localhost");
                } catch {
                  // If URL parsing fails, treat as external
                  return true;
                }
              },
              attributes: {
                target: "_blank",
                rel: "noopener noreferrer",
              },
            },
          },
        },
        mention: {
          feeds: [
            {
              marker: "@",
              minimumCharacters: 1,
              feed: users.map((user) => ({
                id: `@${user.username}`,
                userId: user.id,
                name: user.fullname,
              })),
            },
          ],
        },
      };

      return config;
    },
    [placeholder, users]
  );

  return (
    <div className="border border-border rounded-lg overflow-hidden bg-background">
      <CKEditor
        data={value || ""}
        config={editorConfig}
        onReady={async (editor) => {
          try {
            UploadPlugin(editor);
          } catch (error) {
            console.warn("Failed to initialize upload plugin:", error);
          }

          try {
            const linkCommand = editor.commands?.get("link");
            if (linkCommand) {
              // Override link command to always add target="_blank" for external links
              const originalExecute = linkCommand.execute.bind(linkCommand);
              linkCommand.execute = function(url, attributes = {}) {
                // Check if it's an external link
                const isExternal = url && (
                  url.startsWith('http://') || 
                  url.startsWith('https://') ||
                  url.startsWith('//') ||
                  (url.startsWith('/') && !url.startsWith('/uploads/'))
                );
                
                if (isExternal && !attributes.target) {
                  attributes = {
                    ...attributes,
                    target: "_blank",
                    rel: "noopener noreferrer",
                  };
                }
                return originalExecute(url, attributes);
              };
            }

            // Process existing content to add target="_blank" to links without it
            const currentData = editor.getData();
            if (currentData) {
              const processedData = currentData.replace(
                /<a\s+([^>]*href=["']([^"']+)["'][^>]*)>/gi,
                (match, attrs, href) => {
                  if (attrs.includes('target=')) {
                    return match;
                  }
                  const isExternal = href && (
                    href.startsWith('http://') || 
                    href.startsWith('https://') ||
                    href.startsWith('//') ||
                    (href.startsWith('/') && !href.startsWith('/uploads/'))
                  );
                  if (isExternal) {
                    return `<a ${attrs} target="_blank" rel="noopener noreferrer">`;
                  }
                  return match;
                }
              );
              if (processedData !== currentData) {
                editor.setData(processedData);
              }
            }
          } catch (error) {
            console.warn("Failed to configure link target:", error);
          }

          // Add file upload button to toolbar
          try {
            // Import ButtonView dynamically
            const { default: ButtonView } = await import("@ckeditor/ckeditor5-ui/src/button/buttonview");
            
            // Add file upload button to toolbar
            editor.ui.componentFactory.add("fileUpload", (locale) => {
              const view = new ButtonView(locale);


              // Create hidden file input - accept images, PDFs, and videos
              const fileInput = document.createElement("input");
              fileInput.type = "file";
              fileInput.style.display = "none";
              fileInput.multiple = false;
              fileInput.accept = "image/*,application/pdf,video/*";
              document.body.appendChild(fileInput);

              view.set({
                label: "Upload File (Image, PDF, Video)",
                icon: '<svg viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg" width="20" height="20"><path d="M13 8V2H7v6H2l8 8 8-8h-5zM0 18h20v2H0v-2z" fill="currentColor"/></svg>',
                tooltip: true,
                isToggleable: false,
              });

              view.on("execute", () => {
                fileInput.click();
              });

              fileInput.addEventListener("change", async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;

                // Validate file size
                const maxSize = file.type.startsWith("video/") ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
                if (file.size > maxSize) {
                  alert(`File size exceeds the maximum allowed size (${maxSize / (1024 * 1024)}MB)`);
                  fileInput.value = "";
                  return;
                }

                // Disable button during upload
                view.set("isEnabled", false);

                try {
                  // Upload file directly
                  const formData = new FormData();
                  formData.append("file", file);

                  const response = await fetch(
                    `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000"}/uploads/editor`,
                    {
                      method: "POST",
                      body: formData,
                    }
                  );

                  if (!response.ok) {
                    throw new Error("File upload failed");
                  }

                  const data = await response.json();
                  // Ensure absolute URL
                  const fileUrl = data.url.startsWith("http") 
                    ? data.url 
                    : `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000"}${data.url}`;
                  
                  const isImage = file.type.startsWith("image/");
                  const isVideo = file.type.startsWith("video/");
                  const isPDF = file.type === "application/pdf";

                  if (isImage) {
                    // For images, use the Image plugin to insert inline
                    const imageCommand = editor.commands.get("insertImage");
                    if (imageCommand && imageCommand.isEnabled) {
                      try {
                        // Try to insert image using the command
                        imageCommand.execute(fileUrl);
                      } catch (error) {
                        // Fallback: insert image using model
                        editor.model.change((writer) => {
                          const imageElement = writer.createElement("imageBlock", {
                            src: fileUrl,
                          });
                          const selection = editor.model.document.selection;
                          const insertPosition = selection.getFirstPosition();
                          editor.model.insertContent(imageElement, insertPosition);
                          writer.setSelection(imageElement, "on");
                        });
                      }
                    } else {
                      // Fallback: insert image using model
                      editor.model.change((writer) => {
                        const imageElement = writer.createElement("imageBlock", {
                          src: fileUrl,
                        });
                        const selection = editor.model.document.selection;
                        const insertPosition = selection.getFirstPosition();
                        editor.model.insertContent(imageElement, insertPosition);
                        writer.setSelection(imageElement, "on");
                      });
                    }
                  } else if (isVideo) {
                    // Insert video player
                    editor.model.change((writer) => {
                      const selection = editor.model.document.selection;
                      const insertPosition = selection.getFirstPosition();
                      
                      // Create HTML string for video
                      const videoHtml = `<figure class="media"><video controls src="${fileUrl}" style="max-width: 100%; height: auto;"></video></figure>`;
                      
                      // Insert as raw HTML (for pre-built editor compatibility)
                      const currentData = editor.getData();
                      editor.setData(currentData + videoHtml);
                    });
                  } else {
                    // For PDFs and other files, insert as download link with target="_blank"
                    const linkCommand = editor.commands.get("link");
                    const linkText = data.filename || file.name || "Download file";
                    const fileIcon = isPDF ? "📄" : "📎";
                    const displayText = `${fileIcon} ${linkText}`;

                    // Insert text first, then apply link
                    editor.model.change((writer) => {
                      const selection = editor.model.document.selection;
                      const insertPosition = selection.getFirstPosition();

                      writer.insertText(displayText, insertPosition);

                      const range = writer.createRange(
                        insertPosition,
                        insertPosition.getShiftedBy(displayText.length)
                      );
                      writer.setSelection(range);
                    });

                    // Apply link to selected text with target="_blank"
                    if (linkCommand?.isEnabled) {
                      linkCommand.execute(fileUrl, {
                        target: "_blank",
                        rel: "noopener noreferrer",
                      });
                    }

                    // Move cursor after the link
                    editor.model.change((writer) => {
                      const selection = editor.model.document.selection;
                      const position = selection.getFirstPosition();
                      writer.setSelection(position.getShiftedBy(1));
                      writer.insertText(" ", position.getShiftedBy(1));
                    });
                  }
                } catch (error) {
                  console.error("File upload failed:", error);
                  alert("Failed to upload file. Please try again.");
                } finally {
                  view.set("isEnabled", true);
                  fileInput.value = "";
                }
              });

              return view;
            });
          } catch (error) {
            console.warn("Failed to add file upload button:", error);
          }
        }}
        onChange={(event, editor) => {
          try {
            let data = editor.getData();
            
            // Ensure all external links have target="_blank"
            data = data.replace(
              /<a\s+([^>]*href=["']([^"']+)["'][^>]*)>/gi,
              (match, attrs, href) => {
                // Skip if target already exists
                if (attrs.includes('target=')) {
                  return match;
                }
                // Check if it's an external link
                const isExternal = href && (
                  href.startsWith('http://') || 
                  href.startsWith('https://') ||
                  href.startsWith('//') ||
                  (href.startsWith('/') && !href.startsWith('/uploads/'))
                );
                if (isExternal) {
                  return `<a ${attrs} target="_blank" rel="noopener noreferrer">`;
                }
                return match;
              }
            );
            
            // Update editor if links were modified
            if (data !== editor.getData()) {
              editor.setData(data);
            }
            
            onChange(data);
          } catch (error) {
            console.error("Error getting editor data:", error);
          }
        }}
        onError={(error, { willEditorRestart }) => {
          console.error("CKEditor error:", error);
          if (willEditorRestart) {
            console.warn("Editor will restart");
          }
        }}
      />

      {/* Global CKEditor styles */}
      <style dangerouslySetInnerHTML={{ __html: `
        .ck-editor__editable {
          min-height: ${minHeight}px;
          max-height: 400px;
          overflow-y: auto;
          padding: 12px 16px;
        }

        .ck.ck-editor {
          border: none;
        }

        .ck.ck-toolbar {
          border-bottom: 1px solid hsl(var(--border));
          background: hsl(var(--muted));
        }

        .ck.ck-content {
          background: hsl(var(--background));
          color: hsl(var(--foreground));
        }

        /* List styling - ensure bullets/numbers aren't cut off */
        .ck-content ul,
        .ck-content ol {
          padding-left: 2em;
          margin: 0.5em 0;
        }

        .ck-content ul {
          list-style-type: disc;
        }

        .ck-content ol {
          list-style-type: decimal;
        }

        .ck-content li {
          padding-left: 0.5em;
          margin: 0.25em 0;
        }

        .ck-content ul ul,
        .ck-content ol ol,
        .ck-content ul ol,
        .ck-content ol ul {
          margin-top: 0.25em;
          margin-bottom: 0.25em;
        }

        /* Ensure nested lists have proper indentation */
        .ck-content ul ul {
          list-style-type: circle;
        }

        .ck-content ul ul ul {
          list-style-type: square;
        }

        /* Mention styling */
        .mention {
          background: hsl(var(--primary) / 0.12);
          color: hsl(var(--primary));
          padding: 2px 6px;
          border-radius: 6px;
          font-weight: 500;
          white-space: nowrap;
        }

        /* Image styling */
        .ck-content img {
          max-width: 100%;
          border-radius: 8px;
        }

        /* Video styling */
        .ck-content video {
          max-width: 100%;
          border-radius: 8px;
          margin: 0.5em 0;
        }

        /* File link styling */
        .ck-content a {
          color: hsl(var(--primary));
          text-decoration: underline;
        }

        .ck-content a:hover {
          color: hsl(var(--primary) / 0.8);
        }
      ` }} />
    </div>
  );
};


TextEditor.propTypes = {
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  users: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      username: PropTypes.string.isRequired,
      fullname: PropTypes.string.isRequired,
    })
  ),
  placeholder: PropTypes.string,
  minHeight: PropTypes.number,
};

export default TextEditor;
