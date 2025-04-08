import { Link, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";

const Header = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [username, setUsername] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    // const userData = localStorage.getItem("user");
const userData = localStorage.getItem("user")
    if (userData) {
      const user = JSON.parse(userData);
      setIsLoggedIn(true);
      setUsername(user.username || "User");
      setIsAdmin(user.isAdmin === true); // 🔥 Here!
    }
  }, []);


  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("isAdmin");
    setIsLoggedIn(false);
    setIsAdmin(false);
    setUsername("");
    navigate("/");
  };


  return (
    <header className="bg-gray-900 text-white p-4 shadow-md">
      <div className="container mx-auto flex justify-between items-center">
        {/* Logo */}
        <Link to="/" className="text-xl font-bold text-yellow-400">
          Exam Portal
        </Link>

        {/* Navigation Links */}
        <nav>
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

        {/* Login/Register/Logout Buttons */}
        <div className="flex space-x-2">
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
    </header>
  );
};

export default Header;