
export async function uploadProfileImage(req, res) {
  try {
    const imageBuffer = req.body;
    const apiKey = process.env.IMGBB_API_KEY;
    const contentType = req.headers["content-type"];

    if (!apiKey) {
      return res.status(500).json({
        success: false,
        message: "Image upload service is not configured.",
      });
    }

    if (!Buffer.isBuffer(imageBuffer) || imageBuffer.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please select an image.",
      });
    }

    if (imageBuffer.length > 5 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        message: "Image size must not exceed 5 MB.",
      });
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(contentType)) {
      return res.status(400).json({
        success: false,
        message: "Only JPG, PNG, and WebP images are allowed.",
      });
    }

    const formData = new FormData();

    formData.append(
      "image",
      imageBuffer.toString("base64")
    );

    const response = await fetch(
      `https://api.imgbb.com/1/upload?key=${apiKey}`,
      {
        method: "POST",
        body: formData,
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      console.error("ImgBB upload failed:", result);

      return res.status(502).json({
        success: false,
        message: "Failed to upload image. Please try again.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Image uploaded successfully.",
      imageUrl: result.data.display_url,
    });
  } catch (error) {
    console.error("Profile image upload error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while uploading image.",
    });
  }
}
