import AuthForm from '../AuthForm/AuthForm';
import { ShowRegister } from '../../features/login/loginSlice';

export default function Register() {
  return <AuthForm registration close={ShowRegister} />;
}
