import { Link, useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";

const Header = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [username, setUsername] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const checkAuth = () => {
    const userData = localStorage.getItem("user");
    const sessionId = localStorage.getItem("sessionId");
    
    if (userData && sessionId) {
      try {
        const user = JSON.parse(userData);
        setIsLoggedIn(true);
        setUsername(user.username || "User");
        setIsAdmin(user.isAdmin === true);
      } catch (err) {
        console.error("Error parsing user data:", err);
        setIsLoggedIn(false);
      }
    } else {
      setIsLoggedIn(false);
      setIsAdmin(false);
      setUsername("");
    }
  };

  useEffect(() => {
    checkAuth();
  }, [location.pathname]); // Re-check auth when route changes

  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("isAdmin");
    localStorage.removeItem("token"); // For compatibility
    localStorage.removeItem("sessionId");
    setIsLoggedIn(false);
    setIsAdmin(false);
    setUsername("");
    navigate("/");
  };

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
  };

  return (
    <header className="bg-gray-900 text-white p-4 shadow-md relative z-20">
      <div className="container mx-auto">
        <div className="flex justify-between items-center">
          {/* Logo */}
          <Link to="/" className="text-xl font-bold text-yellow-400">
           Techonquer
          </Link>

          {/* Mobile Menu Button */}
          <button 
            className="lg:hidden focus:outline-none"
            onClick={toggleMobileMenu}
            aria-label="Toggle menu"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              {mobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden lg:block">
            <ul className="flex space-x-6">
              <li>
                <Link to="/" className="hover:text-yellow-400">Home</Link>
              </li>
              {isLoggedIn && (
                <>
                  <li>
                    <Link to="/dashboard" className="hover:text-yellow-400">Dashboard</Link>
                  </li>
                  {isAdmin && (
                    <li>
                      <Link to="/admin" className="hover:text-yellow-400">Admin</Link>
                    </li>
                  )}
                </>
              )}
              <li>
                <Link to="/about" className="hover:text-yellow-400">About us</Link>
              </li>
            </ul>
          </nav>

          {/* Desktop Auth Buttons */}
          <div className="hidden lg:flex items-center space-x-2">
            {isLoggedIn ? (
              <>
                <span className="mr-2">Hello, {username}</span>
                <button
                  onClick={handleLogout}
                  className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="px-4 py-2 bg-yellow-500 text-gray-900 rounded-lg hover:bg-yellow-400">
                  Login
                </Link>
                <Link to="/register" className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden mt-4 bg-gray-800 p-4 rounded-lg">
            <nav className="mb-4">
              <ul className="flex flex-col space-y-3">
                <li>
                  <Link to="/" className="block hover:text-yellow-400" onClick={() => setMobileMenuOpen(false)}>Home</Link>
                </li>
                {isLoggedIn && (
                  <>
                    <li>
                      <Link to="/dashboard" className="block hover:text-yellow-400" onClick={() => setMobileMenuOpen(false)}>Dashboard</Link>
                    </li>
                    {isAdmin && (
                      <li>
                        <Link to="/admin" className="block hover:text-yellow-400" onClick={() => setMobileMenuOpen(false)}>Admin</Link>
                      </li>
                    )}
                  </>
                )}
                <li>
                  <Link to="/about" className="block hover:text-yellow-400" onClick={() => setMobileMenuOpen(false)}>About us</Link>
                </li>
              </ul>
            </nav>
            <div className="flex flex-col space-y-2">
              {isLoggedIn ? (
                <>
                  <span className="mb-2">Hello, {username}</span>
                  <button
                    onClick={() => {
                      handleLogout();
                      setMobileMenuOpen(false);
                    }}
                    className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors text-center"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link 
                    to="/login" 
                    className="px-4 py-2 bg-yellow-500 text-gray-900 rounded-lg hover:bg-yellow-400 text-center"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Login
                  </Link>
                  <Link 
                    to="/register" 
                    className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-center"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;