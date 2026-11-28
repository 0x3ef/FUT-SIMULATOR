import AuthForm from '../AuthForm/AuthForm';
import { ShowLogin } from '../../features/login/loginSlice';

export default function Login() {
  return <AuthForm close={ShowLogin} />;
}
