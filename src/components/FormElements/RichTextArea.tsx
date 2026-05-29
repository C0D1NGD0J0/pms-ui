"use client";
import dynamic from "next/dynamic";
import { Icon } from "@components/Icon";
import React, { ChangeEvent, FocusEvent, useState } from "react";

const Editor = dynamic(() => import("react-simple-wysiwyg"), {
  ssr: false,
  loading: () => <div className="form-input_textarea">Loading editor...</div>,
});

const Toolbar = dynamic(
  () => import("react-simple-wysiwyg").then((mod) => mod.Toolbar),
  {
    ssr: false,
  }
);

const BtnUndo = dynamic(
  () => import("react-simple-wysiwyg").then((mod) => mod.BtnUndo),
  {
    ssr: false,
  }
);

const BtnRedo = dynamic(
  () => import("react-simple-wysiwyg").then((mod) => mod.BtnRedo),
  {
    ssr: false,
  }
);

const BtnBold = dynamic(
  () => import("react-simple-wysiwyg").then((mod) => mod.BtnBold),
  {
    ssr: false,
  }
);

const BtnItalic = dynamic(
  () => import("react-simple-wysiwyg").then((mod) => mod.BtnItalic),
  {
    ssr: false,
  }
);

const BtnUnderline = dynamic(
  () => import("react-simple-wysiwyg").then((mod) => mod.BtnUnderline),
  {
    ssr: false,
  }
);

const BtnStrikeThrough = dynamic(
  () => import("react-simple-wysiwyg").then((mod) => mod.BtnStrikeThrough),
  {
    ssr: false,
  }
);

const BtnBulletList = dynamic(
  () => import("react-simple-wysiwyg").then((mod) => mod.BtnBulletList),
  {
    ssr: false,
  }
);

const BtnNumberedList = dynamic(
  () => import("react-simple-wysiwyg").then((mod) => mod.BtnNumberedList),
  {
    ssr: false,
  }
);

const BtnLink = dynamic(
  () => import("react-simple-wysiwyg").then((mod) => mod.BtnLink),
  {
    ssr: false,
  }
);

const BtnClearFormatting = dynamic(
  () => import("react-simple-wysiwyg").then((mod) => mod.BtnClearFormatting),
  {
    ssr: false,
  }
);

const BtnStyles = dynamic(
  () => import("react-simple-wysiwyg").then((mod) => mod.BtnStyles),
  {
    ssr: false,
  }
);

const Separator = dynamic(
  () => import("react-simple-wysiwyg").then((mod) => mod.Separator),
  {
    ssr: false,
  }
);

interface RichTextAreaProps {
  id?: string;
  name: string;
  value: string;
  onChange: (e: ChangeEvent<HTMLTextAreaElement>) => void;
  onBlur?: (e: FocusEvent<HTMLTextAreaElement>) => void;
  placeholder?: string;
  className?: string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  rows?: number;
  maxLength?: number;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  label?: string;
}

export const RichTextArea: React.FC<RichTextAreaProps> = ({
  id,
  name,
  value,
  onChange,
  onBlur,
  placeholder = "",
  className = "",
  required = false,
  disabled = false,
  readOnly = false,
  maxLength,
  ariaLabel,
  ariaDescribedBy,
  label,
}) => {
  const [isTouched, setIsTouched] = useState(false);

  const handleChange = (e: any) => {
    const htmlValue = e.target.value;

    // Create a synthetic event that matches TextArea's onChange signature
    const syntheticEvent = {
      target: {
        name,
        value: htmlValue,
      },
    } as ChangeEvent<HTMLTextAreaElement>;

    onChange(syntheticEvent);
  };

  const handleBlur = () => {
    setIsTouched(true);
    if (onBlur) {
      const syntheticEvent = {
        target: {
          name,
          value,
        },
      } as FocusEvent<HTMLTextAreaElement>;
      onBlur(syntheticEvent);
    }
  };

  const editorClasses = [
    "rich-text-editor",
    isTouched ? "touched" : "untouched",
    disabled ? "editor-disabled" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="form-input-wrapper">
      {label && (
        <label htmlFor={id} className="form-label">
          {label}
          {required && <span className="required-asterisk">*</span>}
        </label>
      )}
      <div className={editorClasses}>
        <Editor
          value={value || ""}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder={placeholder}
          disabled={disabled || readOnly}
          containerProps={{
            id,
            "aria-label": ariaLabel,
            "aria-describedby": ariaDescribedBy,
            "aria-required": required,
            "aria-invalid": isTouched && required && !value,
          }}
        >
          <Toolbar>
            <BtnUndo />
            <BtnRedo />
            <Separator />
            <BtnBold />
            <BtnItalic />
            <BtnUnderline />
            <BtnStrikeThrough />
            <Separator />
            <BtnBulletList />
            <BtnNumberedList />
            <Separator />
            <BtnLink />
            <Separator />
            <BtnStyles />
            <Separator />
            <BtnClearFormatting />
          </Toolbar>
        </Editor>
      </div>
      {maxLength && (
        <p className="muted mt-1 text-small text-right">
          {value?.length || 0} / {maxLength} characters
        </p>
      )}
      {disabled && (
        <Icon
          name="bx-lock-alt"
          className="form-textarea-lock"
          aria-hidden="true"
        />
      )}
    </div>
  );
};

RichTextArea.displayName = "RichTextArea";
