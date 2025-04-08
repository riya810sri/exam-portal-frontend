import React from 'react';

const Support = () => {
  return (
    <div className="text-white p-8">
      <h1 className="text-3xl font-bold mb-12">Support</h1>

      <div className="flex flex-col items-center justify-center max-w-4xl mx-auto">
        <div className="mb-16 w-full">
          <ul className="space-y-6 list-disc pl-6">
            <li>
              <span>For lab assistance and lab extensions, email: </span>
              <span className="text-blue-400">support@cyberwarfare.live</span>
            </li>
            <li>
              <span>Support hours: Mon-Fri, 10:00 AM - 7:00 PM IST (weekends may have slower response)</span>
            </li>
          </ul>
        </div>

        <div className="w-full flex justify-center">
          <img 
            src="/support-illustration.svg" 
            alt="Support Team" 
            className="w-64 h-64"
            onError={(e) => {
              // Fallback to SVG illustration if image fails to load
              e.target.style.display = 'none';
              const container = e.target.parentNode;
              const svg = document.createElement('div');
              svg.innerHTML = `
                <div class="w-64 h-64 bg-blue-500 bg-opacity-20 rounded-full flex items-center justify-center">
                  <svg class="w-32 h-32 text-blue-400" fill="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path d="M20 10a8 8 0 1 0-16 0c0 1.847.63 3.546 1.686 4.9L4.929 19.657a1 1 0 0 0 1.414 0L9.1 16.9a7.977 7.977 0 0 0 5.8 0l2.757 2.757a1 1 0 0 0 1.414 0l-.657-4.757A7.975 7.975 0 0 0 20 10z"></path>
                    <path d="M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"></path>
                  </svg>
                </div>
              `;
              container.appendChild(svg.firstElementChild);
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default Support; 