// Mengizinkan import CSS biasa (side-effect), mis. `import './tentang.css'`.
// TypeScript 6+ mengaktifkan noUncheckedSideEffectImports secara default,
// sehingga setiap import CSS butuh deklarasi modul.
declare module '*.css';
