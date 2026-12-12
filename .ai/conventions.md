# Coding Conventions (N1–N9) — bpm-gtee-amend-v2

- **N1 (Transport duy nhất)**: Mọi lời gọi API đi qua `callService(operation, params)` ở `src/services/gateway.js`. Không import `axios` trực tiếp, không tự ghép URL.
- **N2 (Antd v5)**: Dùng `App.useApp()` thay vì static `message`/`notification`/`Modal`. Import icon trực tiếp (`@ant-design/icons/es/icons/<Name>`), import locale bản ESM (`antd/es/locale/vi_VN`).
- **N3 (Context bất biến)**: Context sau `validateAndNormalizeBpmContext` bị deep-freeze; mọi thay đổi phải đi qua `updateBpmContext()`.
- **N4 (Zustand store)**: State React-only dùng `create()`; state cần truy cập ngoài React (service, bootstrap) dùng `createStore()` vanilla + accessor.
- **N5 (Export & JSDoc)**: Dùng `export const Name = (...) => ...` (arrow function); UI primitive không default export; viết JSDoc cho mọi export.
- **N6 (Hằng số)**: Dùng `Object.freeze`, đặt tên `UPPER_SNAKE`.
- **N7 (Error & Loading)**: Lỗi render bắt bởi `ErrorBoundary`; thông báo dùng `ToastProvider`/`toast.store`; `GlobalLoading` chỉ dùng cho thao tác blocking toàn cục, loading nội bộ tab dùng `<Loader />`.
- **N8 (Cô lập folder tab)**: Mỗi tab là 1 folder trong `src/app/tabs/<tab>/` với public API `index.jsx`. Cấm tab import tab khác; cấm `src/components/**` import `src/app/**`.
- **N9 (Gate kiểm định)**: Mọi thay đổi phải pass `npm run lint` (0 warning), `npm run test`, `npm run build:embed`, và `scripts/gate.mjs`.
