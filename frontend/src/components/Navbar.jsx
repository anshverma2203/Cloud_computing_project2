import React from 'react';

function Navbar({ user, onLogout }) {
  return (
    <header className="navbar no-print">
      <div className="container nav-inner">
        <div className="brand">
          <span className="brand-title">CloudWise</span>
          <span className="brand-sub">Service Model &amp; Cost Advisor</span>
        </div>

        {user && (
          <div className="nav-user">
            <span className="user-name">Hi, {user.name}</span>
            <button type="button" className="btn btn-outline btn-sm" onClick={onLogout}>
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

export default Navbar;
