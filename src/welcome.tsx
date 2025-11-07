import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Check, Clock, Target, TrendingUp } from 'lucide-react';
import './index.css';

const WelcomePage: React.FC = () => {
  const [step, setStep] = useState(0);

  const handleGetStarted = () => {
    // Open the dashboard
    chrome.runtime.openOptionsPage();
    window.close();
  };

  const steps = [
    {
      icon: <Clock className="w-16 h-16 text-primary" />,
      title: 'Track Your Time Automatically',
      description: 'FocusLog passively tracks how you spend time browsing - just like iPhone Screen Time.',
    },
    {
      icon: <Target className="w-16 h-16 text-primary" />,
      title: 'Tag Sites as Productive or Distracting',
      description: 'Click on any site to tag it as productive, neutral, or distracting. See how much productive vs distracting time you spend each day.',
    },
    {
      icon: <TrendingUp className="w-16 h-16 text-primary" />,
      title: 'Set Limits & Build Streaks',
      description: 'Set time limits for distracting sites. Stay under your limits to build your productivity streak!',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-8">
      <div className="max-w-2xl w-full bg-white rounded-2xl shadow-2xl p-12">
        <div className="text-center mb-12">
          <img
            src="icons/icon-128.png"
            alt="FocusLog"
            className="w-24 h-24 mx-auto mb-6"
          />
          <h1 className="text-4xl font-bold text-gray-900 mb-3">
            Welcome to FocusLog
          </h1>
          <p className="text-lg text-gray-600">
            Your personal productivity tracker
          </p>
        </div>

        <div className="mb-12">
          <div className="flex justify-center mb-8">
            {steps.map((_, index) => (
              <div key={index} className="flex items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    index <= step
                      ? 'bg-primary text-white'
                      : 'bg-gray-200 text-gray-500'
                  }`}
                >
                  {index < step ? (
                    <Check className="w-5 h-5" />
                  ) : (
                    <span>{index + 1}</span>
                  )}
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`w-20 h-1 ${
                      index < step ? 'bg-primary' : 'bg-gray-200'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>

          <div className="text-center">
            <div className="mb-8">{steps[step].icon}</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              {steps[step].title}
            </h2>
            <p className="text-lg text-gray-600 mb-8">
              {steps[step].description}
            </p>
          </div>
        </div>

        <div className="flex gap-4 justify-center">
          {step > 0 && (
            <button
              onClick={() => setStep(step - 1)}
              className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
            >
              Back
            </button>
          )}
          {step < steps.length - 1 ? (
            <button
              onClick={() => setStep(step + 1)}
              className="px-6 py-3 bg-primary text-white rounded-lg font-semibold hover:bg-blue-600 transition-colors"
            >
              Next
            </button>
          ) : (
            <button
              onClick={handleGetStarted}
              className="px-8 py-3 bg-primary text-white rounded-lg font-semibold hover:bg-blue-600 transition-colors"
            >
              Get Started
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<WelcomePage />);
}
