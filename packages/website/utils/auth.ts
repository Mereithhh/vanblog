// The edit link is a convenience only. The admin API verifies the session.
export const checkLogin = () => {
  try {
    return typeof window !== "undefined" && Boolean(window.localStorage.getItem("token"));
  } catch {
    return false;
  }
};
