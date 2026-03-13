import mongoose from "mongoose";

function toNumber(value) {
  return Number.isFinite(Number(value)) ? Number(value) : 0;
}

export async function getAnalyticsOverview(_req, res) {
  try {
    const NewsModel = mongoose.models.News;
    const PageModel = mongoose.models.Page;
    const CommentModel = mongoose.models.Comment;
    const UserModel = mongoose.models.AudienceUser;
    const CategoryModel = mongoose.models.Category;

    const [
      totalPosts,
      totalPages,
      totalComments,
      approvedComments,
      pendingComments,
      totalUsers,
      activeUsers,
      totalCategories,
      topPosts,
      topPages,
    ] = await Promise.all([
      NewsModel ? NewsModel.countDocuments() : 0,
      PageModel ? PageModel.countDocuments() : 0,
      CommentModel ? CommentModel.countDocuments() : 0,
      CommentModel ? CommentModel.countDocuments({ status: "approved" }) : 0,
      CommentModel ? CommentModel.countDocuments({ status: "pending" }) : 0,
      UserModel ? UserModel.countDocuments() : 0,
      UserModel ? UserModel.countDocuments({ status: "active" }) : 0,
      CategoryModel ? CategoryModel.countDocuments({ isActive: true }) : 0,
      NewsModel
        ? NewsModel.find({}, { id: 1, title: 1, slug: 1, createdAt: 1, publishedAt: 1 })
            .sort({ publishedAt: -1, createdAt: -1 })
            .limit(10)
            .lean()
        : [],
      PageModel
        ? PageModel.find({}, { id: 1, title: 1, slug: 1, viewCount: 1, hubClickCount: 1, updatedAt: 1 })
            .sort({ viewCount: -1, hubClickCount: -1, updatedAt: -1 })
            .limit(10)
            .lean()
        : [],
    ]);

    const landingViews = Array.isArray(topPages)
      ? topPages.reduce((sum, item) => sum + toNumber(item?.viewCount), 0)
      : 0;

    return res.json({
      success: true,
      data: {
        totals: {
          posts: toNumber(totalPosts),
          pages: toNumber(totalPages),
          comments: toNumber(totalComments),
          approvedComments: toNumber(approvedComments),
          pendingComments: toNumber(pendingComments),
          users: toNumber(totalUsers),
          activeUsers: toNumber(activeUsers),
          categories: toNumber(totalCategories),
          landingViews: toNumber(landingViews),
        },
        topPosts: Array.isArray(topPosts) ? topPosts : [],
        topPages: Array.isArray(topPages) ? topPages : [],
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to load analytics" });
  }
}
