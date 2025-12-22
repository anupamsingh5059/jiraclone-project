"use client";

import dynamic from "next/dynamic";

// Set CKEditor license key globally (for open source GPL, this can be empty)
if (typeof globalThis !== "undefined" && !globalThis.CKEDITOR_LICENSE_KEY) {
  globalThis.CKEDITOR_LICENSE_KEY = process.env.NEXT_PUBLIC_CKEDITOR_LICENSE_KEY || "";
}

// Cache to ensure Editor class and promise are only created once
let cachedEditorClass = null;
let editorPromise = null;

// Create the editor promise once and reuse it
const createEditorPromise = () => {
  if (editorPromise) {
    return editorPromise;
  }

  editorPromise = Promise.all([
    import("@ckeditor/ckeditor5-react"),
    import("@ckeditor/ckeditor5-editor-classic"),
    import("@ckeditor/ckeditor5-essentials"),
    import("@ckeditor/ckeditor5-basic-styles"),
    import("@ckeditor/ckeditor5-link"),
    import("@ckeditor/ckeditor5-paragraph"),
    import("@ckeditor/ckeditor5-heading"),
    import("@ckeditor/ckeditor5-list"),
    import("@ckeditor/ckeditor5-image"),
    import("@ckeditor/ckeditor5-block-quote"),
    import("@ckeditor/ckeditor5-table"),
    import("@ckeditor/ckeditor5-undo"),
    import("@ckeditor/ckeditor5-mention"),
  ]).then(([
    CKEditorReact,
    { ClassicEditor },
    { Essentials },
    { Bold, Italic },
    { Link },
    { Paragraph },
    { Heading },
    { List },
    { Image },
    { BlockQuote },
    { Table },
    { Undo },
    { Mention },
  ]) => {
    // Set license key before creating editor class
    // For GPL/open source use, leave empty string
    const licenseKey = process.env.NEXT_PUBLIC_CKEDITOR_LICENSE_KEY || "";
    if (typeof globalThis !== "undefined") {
      globalThis.CKEDITOR_LICENSE_KEY = licenseKey;
    }

    // Only create Editor class once - reuse cached version if available
    if (!cachedEditorClass) {
      // Create editor class inline with plugins
      class Editor extends ClassicEditor {
        static builtinPlugins = [
          Essentials,
          Bold,
          Italic,
          Link,
          Paragraph,
          Heading,
          List,
          Image,
          BlockQuote,
          Table,
          Undo,
          Mention,
        ];

        static defaultConfig = {
          // Set licenseKey in defaultConfig - empty string for GPL, or actual key for commercial
          licenseKey: licenseKey || "",
        };
      }
      cachedEditorClass = Editor;
    }

    return {
      default: (props) => (
        <CKEditorReact.CKEditor editor={cachedEditorClass} {...props} />
      ),
    };
  });

  return editorPromise;
};

// Shared CKEditor instance to prevent duplicate modules error
// This ensures only one CKEditor instance is created across the entire app
const CKEditor = dynamic(
  () => createEditorPromise(),
  { ssr: false }
);

export default CKEditor;

