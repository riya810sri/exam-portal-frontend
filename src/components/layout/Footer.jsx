const Footer = () => {
    return (
      <footer className="bg-gray-900 text-gray-400 p-4 mt-10 text-center">
        <p>© {new Date().getFullYear()} Techonquer . All Rights Reserved.</p>
        <p className="text-sm text-gray-500 mt-2">
          Made And Maintained ❤️ <a href="https://durbhasigurukulam.com" className="hover:text-gray-300 transition-colors">Durbhasi Gurukulam</a>
        </p>
      </footer>
    );
  };
  
  export default Footer;
  