/**

PUBLIC API của tab customerRequest — boundary duy nhất của folder tab.

Registry src/app/tabs/index.js chỉ được import từ đây; các folder tab

KHÁC cấm deep-import vào bên trong folder này (xem .ai/conventions.md N8).
*/
export { CustomerRequestTab } from './CustomerRequestTab.jsx';

