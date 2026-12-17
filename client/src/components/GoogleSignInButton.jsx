export default function GoogleSignInButton() {
  return (
    <button
      type="button"
      disabled
      className="w-full flex items-center justify-center gap-3 bg-white text-gray-400 font-medium py-2.5 px-4 border border-gray-200 rounded-lg shadow-sm opacity-70 cursor-not-allowed"
      title="Google sign-in is not configured"
    >
      <span>Google sign-in unavailable</span>
    </button>
  );
}
