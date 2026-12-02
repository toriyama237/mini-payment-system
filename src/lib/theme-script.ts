export const themeKey = "mini-payment-system.theme";

// Runs before the first paint, so a dark page never flashes white. Kept apart from the hook because the layout is a server file.
export const themeScript = `try{var s=localStorage.getItem("${themeKey}");if(s==="dark"||(!s&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;
