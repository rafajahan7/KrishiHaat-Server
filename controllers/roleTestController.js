
export const getUserDashboard = (req, res) => {
  res.status(200).json({
    success: true,
    message: "User dashboard access granted!",
    user: req.user,
  });
};

export const getOperatorDashboard = (req, res) => {
  res.status(200).json({
    success: true,
    message: "Operator dashboard access granted!",
    user: req.user,
  });
};

export const getAdminDashboard = (req, res) => {
  res.status(200).json({
    success: true,
    message: "Admin dashboard access granted!",
    user: req.user,
  });
};
