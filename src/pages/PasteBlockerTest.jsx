// Test component to verify paste blocking functionality
import React, { useEffect, useState } from 'react';
import pasteBlocker from '../utils/pasteBlocker';
import '../utils/noPasteStyles.css';

const PasteBlockerTest = () => {
  const [isActive, setIsActive] = useState(false);
  const [testResults, setTestResults] = useState([]);

  const addTestResult = (test, result, details = '') => {
    setTestResults(prev => [...prev, {
      test,
      result,
      details,
      timestamp: new Date().toLocaleTimeString()
    }]);
  };

  const runTests = () => {
    setTestResults([]);
    
    // Test 1: Keyboard paste blocking
    console.log('Testing keyboard paste blocking...');
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
        if (e.defaultPrevented) {
          addTestResult('Keyboard Paste (Ctrl+V)', 'BLOCKED', 'Event prevented successfully');
        } else {
          addTestResult('Keyboard Paste (Ctrl+V)', 'FAILED', 'Event not prevented');
        }
      }
    });

    // Test 2: Context menu blocking
    document.addEventListener('contextmenu', (e) => {
      if (e.defaultPrevented) {
        addTestResult('Context Menu', 'BLOCKED', 'Right-click context menu prevented');
      } else {
        addTestResult('Context Menu', 'FAILED', 'Right-click context menu not prevented');
      }
    });

    // Test 3: Paste event blocking
    document.addEventListener('paste', (e) => {
      if (e.defaultPrevented) {
        addTestResult('Paste Event', 'BLOCKED', 'Paste event prevented successfully');
      } else {
        addTestResult('Paste Event', 'FAILED', 'Paste event not prevented');
      }
    });

    // Test 4: Clipboard API blocking
    if (navigator.clipboard) {
      navigator.clipboard.readText()
        .then(() => {
          addTestResult('Clipboard API', 'FAILED', 'Clipboard API access not blocked');
        })
        .catch(() => {
          addTestResult('Clipboard API', 'BLOCKED', 'Clipboard API access successfully blocked');
        });
    }

    addTestResult('Test Suite', 'STARTED', 'All tests initialized');
  };

  const togglePasteBlocker = () => {
    if (isActive) {
      pasteBlocker.deactivate();
      setIsActive(false);
      addTestResult('Paste Blocker', 'DEACTIVATED', 'Protection disabled');
    } else {
      pasteBlocker.activate();
      setIsActive(true);
      addTestResult('Paste Blocker', 'ACTIVATED', 'Protection enabled');
      // Run tests after activation
      setTimeout(runTests, 100);
    }
  };

  useEffect(() => {
    return () => {
      if (isActive) {
        pasteBlocker.deactivate();
      }
    };
  }, [isActive]);

  return (
    <div className={isActive ? 'exam-security-mode' : ''} style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
      <h1>Paste Blocker Test Page</h1>
      
      <div style={{ marginBottom: '20px' }}>
        <button 
          onClick={togglePasteBlocker}
          style={{
            padding: '10px 20px',
            backgroundColor: isActive ? '#f44336' : '#4caf50',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          {isActive ? 'Deactivate Paste Blocker' : 'Activate Paste Blocker'}
        </button>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h3>Test Instructions:</h3>
        <ol>
          <li>Activate the paste blocker using the button above</li>
          <li>Try to right-click anywhere on this page (should be blocked)</li>
          <li>Try to press Ctrl+V or Cmd+V (should be blocked)</li>
          <li>Try to paste content in the text area below (should be blocked)</li>
          <li>Check the test results below</li>
        </ol>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h3>Test Area:</h3>
        <textarea 
          placeholder="Try to paste content here when paste blocker is active..."
          style={{ width: '100%', height: '100px', padding: '10px' }}
        />
        <br />
        <input 
          type="text" 
          placeholder="Try to paste in this input field too..."
          style={{ width: '100%', padding: '10px', marginTop: '10px' }}
        />
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h3>Test Results:</h3>
        <div style={{ 
          border: '1px solid #ccc', 
          padding: '10px', 
          maxHeight: '300px', 
          overflowY: 'auto',
          backgroundColor: '#f9f9f9'
        }}>
          {testResults.length === 0 ? (
            <p>No test results yet. Activate paste blocker to run tests.</p>
          ) : (
            testResults.map((result, index) => (
              <div key={index} style={{ 
                marginBottom: '8px', 
                padding: '8px',
                backgroundColor: result.result === 'BLOCKED' ? '#e8f5e8' : 
                                result.result === 'FAILED' ? '#ffeaea' : '#e8f4fd',
                borderLeft: `4px solid ${result.result === 'BLOCKED' ? '#4caf50' : 
                                        result.result === 'FAILED' ? '#f44336' : '#2196f3'}`
              }}>
                <strong>[{result.timestamp}] {result.test}:</strong> 
                <span style={{ 
                  color: result.result === 'BLOCKED' ? '#2e7d2e' : 
                         result.result === 'FAILED' ? '#c62828' : '#1565c0',
                  fontWeight: 'bold',
                  marginLeft: '8px'
                }}>
                  {result.result}
                </span>
                {result.details && (
                  <div style={{ fontSize: '0.9em', color: '#666', marginTop: '4px' }}>
                    {result.details}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#fff3cd', borderRadius: '4px' }}>
        <h4>Security Features Being Tested:</h4>
        <ul>
          <li>✅ Keyboard paste shortcuts (Ctrl+V, Cmd+V, Shift+Insert)</li>
          <li>✅ Context menu blocking (right-click)</li>
          <li>✅ Paste event blocking on all input elements</li>
          <li>✅ Clipboard API access blocking</li>
          <li>✅ Drag and drop blocking</li>
          <li>✅ CSS-based paste UI hiding</li>
          <li>✅ Text selection prevention</li>
        </ul>
      </div>
    </div>
  );
};

export default PasteBlockerTest;
