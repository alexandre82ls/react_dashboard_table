import "./navbar.scss"

const NavBar = () => {
  return (
    <div className="navbar">
      <div className="logo">
        <img src="logo.svg" alt="" />
        <span>alexadmin</span>
      </div>
      <div className="icons">
        <img src="/settings.svg" alt="" className="icon" />
        <div className="notification">
          <img src="/notifications.svg" alt="" />
          <span>1</span>
        </div>
        <div className="user">
          <img src="https://wallpapercave.com/wp/wp10127368.jpg?auto=compress&cs=tinysrgb&w=1600&lazy=load" alt="" />
          <span>Jane</span>
        </div>
      </div>
    </div>
  )
}

export default NavBar