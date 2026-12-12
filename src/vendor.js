import * as React from 'react';
import * as ReactDOM from 'react-dom';
import * as ReactDOMClient from 'react-dom/client';
import * as ReactJsxRuntime from 'react/jsx-runtime';
import * as Zustand from 'zustand';
import * as ZustandVanilla from 'zustand/vanilla';
import axios from 'axios';

const wrapInterop = (mod) => {
  if (mod && typeof mod === 'object' && 'default' in mod) {
    return mod;
  }
  return Object.assign({}, mod, { default: mod });
};

/**
 * Vendor bundle dùng chung cho EMBED (dist-embed/bg-amend-vendor.js).
 * Expose window.BgAmendVendor để bg-amend-app.js resolve externals.
 */
const BgAmendVendor = Object.freeze({
  React: wrapInterop(React),
  ReactDOM: wrapInterop(ReactDOM),
  ReactDOMClient: wrapInterop(ReactDOMClient),
  ReactJsxRuntime: wrapInterop(ReactJsxRuntime),
  Zustand: wrapInterop(Zustand),
  ZustandVanilla: wrapInterop(ZustandVanilla),
  Axios: Object.assign(axios, { default: axios }),
});

if (typeof window !== 'undefined') {
  window.BgAmendVendor = BgAmendVendor;
}

export default BgAmendVendor;
