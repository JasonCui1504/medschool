"use client";

import { quietBtnCls } from "../../../ui";

export default function PrintButton() {
  return (
    <button className={quietBtnCls} onClick={() => window.print()}>
      Print
    </button>
  );
}
