import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Form, Badge } from 'react-bootstrap';
import { FaHeart, FaRegHeart, FaComment, FaBookmark, FaRegBookmark, FaCheckCircle } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export default function PostCard({ post, onUpdated }) {
  const { user } = useAuth();
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [likes, setLikes] = useState(post.likes || []);
  const [bookmarks, setBookmarks] = useState(post.bookmarks || []);
  const [comments, setComments] = useState(post.comments || []);

  const isLiked = likes.includes(user?._id);
  const isBookmarked = bookmarks.includes(user?._id);

  const handleLike = async () => {
    const { data } = await api.post(`/posts/${post._id}/like`);
    setLikes(data.likes);
    if (onUpdated) onUpdated();
  };

  const handleBookmark = async () => {
    const { data } = await api.post(`/posts/${post._id}/bookmark`);
    setBookmarks(data.bookmarks);
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    const { data } = await api.post(`/posts/${post._id}/comment`, { text: commentText });
    setComments(data.comments);
    setCommentText('');
  };

  return (
    <div className="dkac-card mb-3">
      <div className="d-flex justify-content-between align-items-start mb-2">
        <Link
          to={`/profile/${post.author?.nickname}`}
          className="d-flex align-items-center gap-2 text-decoration-none text-reset"
        >
          <img
            src={post.author?.avatarUrl || '/dkac-emblem.png'}
            alt={post.author?.nickname}
            style={{ width: 42, height: 42, borderRadius: '50%', objectFit: 'cover' }}
          />
          <div>
            <div className="fw-bold d-flex align-items-center gap-1">
              <span>{post.author?.fullName}</span>
              <span className="text-muted fw-normal small">• {post.author?.department}</span>
            </div>
            <div className="small text-muted d-flex align-items-center gap-2">
              <span>@{post.author?.nickname}</span>
              <span className="text-success fw-semibold">
                <FaCheckCircle className="me-1" /> Verified ID
              </span>
              <span>• {new Date(post.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
        </Link>
        <Badge bg="light" text="dark" className="border">
          {post.departmentTag}
        </Badge>
      </div>

      <p className="mb-2" style={{ whiteSpace: 'pre-wrap' }}>
        {post.content}
      </p>

      {post.codeSnippet && (
        <pre className="dkac-code-block mb-2">{post.codeSnippet}</pre>
      )}

      {post.mediaUrl && (
        <img
          src={post.mediaUrl}
          alt="Post attachment"
          className="img-fluid rounded mb-2 w-100"
          style={{ maxHeight: 380, objectFit: 'cover' }}
        />
      )}

      <div className="d-flex justify-content-between align-items-center pt-2 border-top">
        <div className="d-flex gap-3">
          <Button variant="link" size="sm" className="p-0 text-decoration-none text-reset" onClick={handleLike}>
            {isLiked ? <FaHeart className="text-danger me-1" /> : <FaRegHeart className="me-1" />}
            {likes.length} Likes
          </Button>
          <Button
            variant="link"
            size="sm"
            className="p-0 text-decoration-none text-reset"
            onClick={() => setShowComments(!showComments)}
          >
            <FaComment className="me-1" />
            {comments.length} Comments
          </Button>
        </div>
        <Button variant="link" size="sm" className="p-0 text-decoration-none text-reset" onClick={handleBookmark}>
          {isBookmarked ? <FaBookmark className="text-primary me-1" /> : <FaRegBookmark className="me-1" />}
          {isBookmarked ? 'Saved' : 'Bookmark'}
        </Button>
      </div>

      {showComments && (
        <div className="mt-3 pt-2 border-top">
          {comments.map((c) => (
            <div key={c._id} className="small mb-2">
              <Link to={`/profile/${c.author?.nickname}`} className="fw-bold text-decoration-none me-1">
                @{c.author?.nickname}
              </Link>
              <span>{c.text}</span>
            </div>
          ))}
          <Form onSubmit={handleComment} className="d-flex gap-2 mt-2">
            <Form.Control
              size="sm"
              placeholder="Write an academic comment..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
            />
            <Button type="submit" size="sm" variant="primary">
              Reply
            </Button>
          </Form>
        </div>
      )}
    </div>
  );
}
