import { Navigate } from "react-router-dom";
import { AppContext } from "../context/AppContext";
import React from "react";
import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar";

const Layout = () => {
  const {ready, isLoggedIn} = React.useContext(AppContext)
  if (!ready) return <p>Loading…</p>
  if (!isLoggedIn) return <Navigate to="/login" replace />
  return (
    <div>
      <div className="min-h-screen bg-transparent">
        <Navbar />
        <Outlet />
      </div>
    </div>
  );
};

export default Layout;
