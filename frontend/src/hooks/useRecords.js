import { useState, useEffect, useCallback } from 'react';
import apiClient from '../api/axios';

export function useRecords() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.get('/api/records');
      setRecords(response.data);
    } catch (err) {
      const message =
        err.response?.data?.error || 'Failed to fetch records. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const createRecord = useCallback(async (data) => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.post('/api/records', data);
      setRecords((prev) => [response.data, ...prev]);
      return response.data;
    } catch (err) {
      const message =
        err.response?.data?.error || 'Failed to create record. Please try again.';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateRecord = useCallback(async (id, data) => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.put(`/api/records/${id}`, data);
      setRecords((prev) =>
        prev.map((record) => (record.id === id ? response.data : record))
      );
      return response.data;
    } catch (err) {
      const message =
        err.response?.data?.error || 'Failed to update record. Please try again.';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteRecord = useCallback(async (id) => {
    setLoading(true);
    setError(null);
    try {
      await apiClient.delete(`/api/records/${id}`);
      setRecords((prev) => prev.filter((record) => record.id !== id));
    } catch (err) {
      const message =
        err.response?.data?.error || 'Failed to delete record. Please try again.';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  return {
    records,
    loading,
    error,
    fetchRecords,
    createRecord,
    updateRecord,
    deleteRecord,
  };
}
