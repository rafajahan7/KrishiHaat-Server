
export const getProtectedData = (req, res) => {
  res.status(200).json({
    success: true,
    message: "JWT authentication successful!",
    user: req.user,
  });
};
