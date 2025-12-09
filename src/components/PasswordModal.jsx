// src/components/PasswordModal.jsx
import React from 'react';
import Modal from './ui/Modal';
import Button from './ui/Button';

const PasswordModal = ({ isOpen, onClose, tempPassword, userName }) => {
  const copyToClipboard = () => {
    navigator.clipboard.writeText(tempPassword);
    alert('Password copied to clipboard!');
  };

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Temporary Password Generated">
      <div className="space-y-4 p-4">
        <p className="text-gray-600">
          Temporary password for <strong>{userName}</strong>:
        </p>
        
        <div className="bg-gray-100 p-3 rounded-lg flex items-center justify-between">
          <code className="text-lg font-mono font-bold">{tempPassword}</code>
          <Button
            variant="outline"
            size="sm"
            onClick={copyToClipboard}
            className="ml-2"
          >
            Copy
          </Button>
        </div>

        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
          <p className="text-sm text-yellow-700">
            ⚠️ <strong>Important:</strong> This password is only shown once. 
            Please save it securely as the user will need it to login.
          </p>
        </div>

        <div className="flex justify-end">
          <Button onClick={onClose}>
            I've Saved the Password
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default PasswordModal;