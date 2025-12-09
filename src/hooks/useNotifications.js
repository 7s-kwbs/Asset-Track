import { useState, useEffect, useCallback } from 'react';
import { notificationApi } from '../services/api';

export const useNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch notifications from API
  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await notificationApi.getNotifications();
      setNotifications(response.data);
    } catch (err) {
      const errorMessage = err.userMessage || 'Failed to fetch notifications';
      setError(errorMessage);
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Mark a notification as read
  const markAsRead = async (id) => {
    try {
      await notificationApi.markAsRead(id);
      // Optimistic UI update
      setNotifications(prev => prev.map(notification =>
        notification.id === id ? { ...notification, isRead: true } : notification
      ));
    } catch (err) {
      console.error('Error marking notification as read:', err);
      // Re-fetch to ensure sync with server
      await fetchNotifications();
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      await notificationApi.markAllAsRead();
      // Optimistic UI update
      setNotifications(prev => prev.map(notification => ({
        ...notification,
        isRead: true
      })));
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
      await fetchNotifications();
    }
  };

  // Delete a notification
  const deleteNotification = async (id) => {
    try {
      await notificationApi.deleteNotification(id);
      // Optimistic UI update
      setNotifications(prev => prev.filter(notification => notification.id !== id));
    } catch (err) {
      console.error('Error deleting notification:', err);
      await fetchNotifications();
    }
  };

  // Clear all notifications
  const clearAll = async () => {
    try {
      await notificationApi.clearAll();
      setNotifications([]);
    } catch (err) {
      console.error('Error clearing all notifications:', err);
      await fetchNotifications();
    }
  };

  // Get unread count
  const unreadCount = notifications.filter(n => !n.isRead).length;

  // Refresh notifications
  const refresh = () => {
    fetchNotifications();
  };

  // Fetch notifications on component mount
  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  return {
    notifications,
    loading,
    error,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAll,
    refresh,
  };
};