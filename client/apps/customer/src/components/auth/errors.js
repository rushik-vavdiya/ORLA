// Text to show in a toast
export const getErrorMessage = (error) =>
  error?.response?.data?.message || (error?.request ? "Cannot reach the server" : "Something went wrong");

// { email: "This email is already registered", ... } for showing under inputs
export const getFieldErrors = (error) => {
  const fields = {};
  for (const item of error?.response?.data?.errors || []) {
    if (!fields[item.field]) fields[item.field] = item.message;
  }
  return fields;
};

export const getErrorCode = (error) => error?.response?.data?.code;
