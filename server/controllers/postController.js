const Post = require('../models/Post');
const { uploadBufferToStorage } = require('../middleware/uploadMiddleware');
const { createAndEmitNotification } = require('../utils/notificationHelper');

const PUBLIC_AUTHOR_FIELDS = 'fullName nickname role collegeName department batch avatarUrl verificationStatus';

exports.getFeed = async (req, res) => {
  try {
    const { filter = 'all', authorId, saved } = req.query;
    const query = {};

    if (filter === 'department') {
      query.departmentTag = req.user.department;
    } else if (filter === 'inter-college') {
      query.category = 'inter-college';
    } else if (filter === 'project') {
      query.category = 'project';
    }

    if (authorId) query.author = authorId;
    if (saved === 'true') query.bookmarks = req.user._id;

    const posts = await Post.find(query)
      .populate('author', PUBLIC_AUTHOR_FIELDS)
      .populate('comments.author', PUBLIC_AUTHOR_FIELDS)
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json({ posts });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load feed', error: err.message });
  }
};

exports.createPost = async (req, res) => {
  try {
    const { content, codeSnippet = '', departmentTag, category = 'general' } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Post content cannot be empty.' });
    }

    const mediaUrl = req.file ? await uploadBufferToStorage(req.file, 'dkanetwork/posts') : '';
    const hashtags = (content.match(/#[a-zA-Z0-9_]+/g) || []).slice(0, 10);

    const post = await Post.create({
      author: req.user._id,
      content: content.trim(),
      mediaUrl,
      codeSnippet,
      departmentTag: departmentTag || req.user.department,
      category,
      hashtags,
    });

    const populated = await Post.findById(post._id).populate('author', PUBLIC_AUTHOR_FIELDS);
    res.status(201).json({ post: populated });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create post', error: err.message });
  }
};

exports.toggleLike = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found.' });

    const userId = req.user._id.toString();
    const liked = post.likes.some((id) => id.toString() === userId);
    if (liked) {
      post.likes = post.likes.filter((id) => id.toString() !== userId);
    } else {
      post.likes.push(req.user._id);
      if (post.author.toString() !== userId) {
        const io = req.app.get('io');
        await createAndEmitNotification(io, {
          recipient: post.author,
          type: 'social',
          title: 'Social Interaction',
          message: `@${req.user.nickname} liked your post: "${post.content.slice(0, 60)}..."`,
          actionUrl: '/',
          actor: req.user._id,
        });
      }
    }

    await post.save();
    res.status(200).json({ likes: post.likes, liked: !liked });
  } catch (err) {
    res.status(500).json({ message: 'Failed to toggle like', error: err.message });
  }
};

exports.toggleBookmark = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found.' });

    const userId = req.user._id.toString();
    const bookmarked = post.bookmarks.some((id) => id.toString() === userId);
    post.bookmarks = bookmarked
      ? post.bookmarks.filter((id) => id.toString() !== userId)
      : [...post.bookmarks, req.user._id];

    await post.save();
    res.status(200).json({ bookmarks: post.bookmarks, bookmarked: !bookmarked });
  } catch (err) {
    res.status(500).json({ message: 'Failed to toggle bookmark', error: err.message });
  }
};

exports.addComment = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Comment text is required.' });
    }
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found.' });

    post.comments.push({ author: req.user._id, text: text.trim() });
    await post.save();
    const populated = await Post.findById(post._id).populate('comments.author', PUBLIC_AUTHOR_FIELDS);

    res.status(201).json({ comments: populated.comments });
  } catch (err) {
    res.status(500).json({ message: 'Failed to add comment', error: err.message });
  }
};
