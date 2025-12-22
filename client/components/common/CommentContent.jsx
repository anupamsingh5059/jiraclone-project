"use client";

import { useMemo } from "react";
import { File, Download, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/Button";

/**
 * Component to render CKEditor HTML content with proper styling
 * All attachments (images, videos, PDFs) are embedded in the HTML content from the editor
 */
const CommentContent = ({ content }) => {
  // Handle empty content
  if (!content || content.trim() === "") {
    return (
      <div className="text-sm text-muted-foreground italic">
        No content
      </div>
    );
  }

  // Extract file links from HTML content
  const fileLinks = useMemo(() => {
    if (!content) return [];
    
    const parser = new DOMParser();
    const doc = parser.parseFromString(content, "text/html");
    const links = doc.querySelectorAll("a[href]");
    
    const files = [];
    links.forEach((link) => {
      const href = link.getAttribute("href");
      const text = link.textContent.trim();
      
      // Check if it's a file link (starts with /uploads/)
      if (href && href.startsWith("/uploads/") && !href.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i)) {
        files.push({
          url: href,
          filename: text || href.split("/").pop(),
          isImage: false,
        });
      }
    });
    
    return files;
  }, [content]);

  // Extract image links from HTML content
  const imageLinks = useMemo(() => {
    if (!content) return [];
    
    const parser = new DOMParser();
    const doc = parser.parseFromString(content, "text/html");
    const images = doc.querySelectorAll("img[src]");
    
    const imgs = [];
    images.forEach((img) => {
      const src = img.getAttribute("src");
      if (src && src.startsWith("/uploads/")) {
        imgs.push({
          url: src,
          alt: img.getAttribute("alt") || "Image",
        });
      }
    });
    
    return imgs;
  }, [content]);

  // Get full URL for file
  const getFileUrl = (url) => {
    if (url.startsWith("http")) return url;
    return `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000"}${url}`;
  };

  return (
    <div className="space-y-3">
      {/* Render CKEditor HTML content with proper styling */}
      <div
        className="ck-content prose prose-sm max-w-none
          prose-headings:text-foreground prose-headings:font-semibold prose-headings:mb-2 prose-headings:mt-4
          prose-h1:text-xl prose-h2:text-lg prose-h3:text-base
          prose-p:text-foreground prose-p:my-2 prose-p:leading-relaxed
          prose-strong:text-foreground prose-strong:font-semibold
          prose-em:text-foreground prose-em:italic
          prose-ul:text-foreground prose-ul:my-2 prose-ul:list-disc prose-ul:pl-6 prose-ul:space-y-1
          prose-ol:text-foreground prose-ol:my-2 prose-ol:list-decimal prose-ol:pl-6 prose-ol:space-y-1
          prose-li:text-foreground prose-li:my-1 prose-li:leading-relaxed
          prose-a:text-primary prose-a:underline hover:prose-a:text-primary/80 prose-a:break-all
          [&_a]:target-blank
          prose-blockquote:text-muted-foreground prose-blockquote:border-l-4 prose-blockquote:border-border prose-blockquote:pl-4 prose-blockquote:italic prose-blockquote:my-4
          prose-table:text-foreground prose-table:w-full prose-table:border-collapse prose-table:my-4
          prose-th:text-foreground prose-th:border prose-th:border-border prose-th:p-2 prose-th:bg-muted prose-th:font-semibold
          prose-td:text-foreground prose-td:border prose-td:border-border prose-td:p-2
          prose-img:rounded-lg prose-img:max-w-full prose-img:my-4 prose-img:border prose-img:border-border
          prose-code:text-foreground prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:text-sm
          prose-pre:bg-muted prose-pre:p-4 prose-pre:rounded-lg prose-pre:overflow-x-auto
          [&_*]:text-foreground [&_ul]:list-disc [&_ol]:list-decimal"
        dangerouslySetInnerHTML={{ 
          __html: content?.replace(
            /<a\s+([^>]*href=["']([^"']+)["'][^>]*)>/gi,
            (match, attrs, href) => {
              // Check if target="_blank" already exists
              if (attrs.includes('target=')) {
                return match;
              }
              // Add target="_blank" and rel="noopener noreferrer" if not present
              const isExternal = href && (
                href.startsWith('http://') || 
                href.startsWith('https://') ||
                href.startsWith('//')
              );
              if (isExternal) {
                return `<a ${attrs} target="_blank" rel="noopener noreferrer">`;
              }
              return match;
            }
          ) || content
        }}
      />

      {/* Display extracted images */}
      {imageLinks.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-3">
          {imageLinks.map((img, idx) => (
            <div key={idx} className="relative group">
              <img
                src={getFileUrl(img.url)}
                alt={img.alt}
                className="max-w-xs max-h-48 rounded-lg border border-border object-contain"
              />
            </div>
          ))}
        </div>
      )}

      {/* Display extracted file attachments (PDFs, etc. that are links) */}
      {fileLinks.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-3">
          {fileLinks.map((file, idx) => (
            <Button
              key={idx}
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => window.open(getFileUrl(file.url), "_blank")}
            >
              <File className="h-4 w-4" />
              <span className="truncate max-w-[200px]">{file.filename}</span>
              <Download className="h-3 w-3" />
            </Button>
          ))}
        </div>
      )}
    </div>
  );
};

export default CommentContent;

