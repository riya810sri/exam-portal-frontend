// Test endpoints for security event testing
// This file is specifically for testing security events on localhost:50505

const TEST_SECURITY_SERVER_URL = 'http://localhost:50505';

export const TEST_ENDPOINTS = {
    // Test security event endpoint - redirects to test server
    securityEvent: (examId) => ({
        url: `${TEST_SECURITY_SERVER_URL}/api/security-events/${examId}`,
        method: 'POST'
    }),
    
    // Test generic security endpoint
    testSecurityEvent: {
        url: `${TEST_SECURITY_SERVER_URL}/api/test-security-event`,
        method: 'POST'
    },
    
    // Batch security events for testing
    batchSecurityEvents: {
        url: `${TEST_SECURITY_SERVER_URL}/api/batch-security-events`,
        method: 'POST'
    }
};

export { TEST_SECURITY_SERVER_URL };
