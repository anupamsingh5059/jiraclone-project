const Input = ({
  className,
  type = "text",
  error,
  label,
  ...props
}) => {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-2 transition-colors">
          {label}
        </label>
      )}
      <input
        type={type}
        className={`flex h-11 w-full rounded-lg border transition-all duration-200 bg-white px-4 py-2.5 text-sm text-gray-700
          focus:outline-none focus:ring-1 focus:ring-offset-0 
          disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-gray-50
          ${
            error
              ? "border-red-400 focus:border-red-500 focus:ring-red-500 bg-red-50/50"
              : "border-gray-300 focus:border-blue-500 focus:ring-blue-500 hover:border-gray-400"
          } ${className || ""}`}
        {...props}
      />
      {error && (
        <p className="mt-2 text-sm text-red-600 animate-in fade-in slide-in-from-top-1">
          {error}
        </p>
      )}
    </div>
  );
};

export default Input;
