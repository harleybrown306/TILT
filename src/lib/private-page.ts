// Presentation/cache scope only. Page readers and RLS still authorize access.
export function isPrivatePage(pathname: string) {
  return pathname === "/" || /^\/(teams|programs|training|training-resume|athletes|admin|settings)(\/|$)/.test(pathname);
}

export const privatePageCacheControl = "private, no-store, max-age=0, must-revalidate";
