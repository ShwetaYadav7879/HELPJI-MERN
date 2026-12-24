import { useState } from 'react';
import Login from './Login';
import Signup from './Signup';
import RoleSelection from './RoleSelection';

export default function AuthRouter({ onEnterApp }) {
  // screen: login | signup | role-selection
  const [screen, setScreen] = useState('login');
  const navigate = (target, param) => {
    switch (target) {
      case 'login':
        setScreen('login');
        break;
      case 'signup':
        setScreen('signup');
        break;
      case 'role-selection':
        setScreen('role-selection');
        break;
      case 'app':
        onEnterApp?.(param || 'customer');
        break;
      case 'landing':
        setScreen('login');
        break;
      default:
        break;
    }
  };

  switch (screen) {
    case 'login':
      return <Login onNavigate={navigate} />;
    case 'signup':
      return <Signup onNavigate={navigate} />;
    case 'role-selection':
      return <RoleSelection onNavigate={navigate} />;
    default:
      return <Login onNavigate={navigate} />;
  }
}
