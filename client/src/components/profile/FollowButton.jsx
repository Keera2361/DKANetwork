import React, { useState } from 'react';
import { Button } from 'react-bootstrap';
import { FaCheck, FaUserPlus } from 'react-icons/fa';
import api from '../../services/api';

export default function FollowButton({ targetUserId, initialFollowing, onToggled }) {
  const [following, setFollowing] = useState(initialFollowing);
  const [loading, setLoading] = useState(false);

  const handleToggle = async () => {
    setLoading(true);
    try {
      const { data } = await api.post(`/users/follow/${targetUserId}`);
      setFollowing(data.following);
      if (onToggled) onToggled(data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant={following ? 'outline-secondary' : 'primary'}
      size="sm"
      onClick={handleToggle}
      disabled={loading}
    >
      {following ? (
        <>
          <FaCheck className="me-1" /> Followed
        </>
      ) : (
        <>
          <FaUserPlus className="me-1" /> Follow
        </>
      )}
    </Button>
  );
}
