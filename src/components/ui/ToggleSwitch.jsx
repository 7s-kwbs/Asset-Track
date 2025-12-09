// src/components/ui/ToggleSwitch.jsx
const ToggleSwitch = ({ isOn, handleToggle, onLabel = "Bulk", offLabel = "Single" }) => {
  return (
    <div className="flex items-center space-x-2">
      <span className={`text-sm font-medium ${!isOn ? 'text-blue-600' : 'text-gray-500'}`}>
        {offLabel}
      </span>
      <button
        type="button"
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
          isOn ? 'bg-blue-600' : 'bg-gray-200'
        }`}
        onClick={handleToggle}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
            isOn ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
      <span className={`text-sm font-medium ${isOn ? 'text-blue-600' : 'text-gray-500'}`}>
        {onLabel}
      </span>
    </div>
  );
};

export default ToggleSwitch;