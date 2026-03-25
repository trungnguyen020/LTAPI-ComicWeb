import "./App.css";
import { Home } from "./Components/Home";
import DetailPage from "./Components/DetailPage";
import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import "./index.css";
import Gerne from "./Components/Gerne";
import Trending from "./Components/Trending";
import Search from "./Components/Search";
import Login from "./Components/Login";
import Register from "./Components/Register";
import Favorites from "./Components/Favorites";
import Profile from "./Components/Profile";
import History from "./Components/History";
import PrivateRoute from "./Components/PrivateRoute";
import { AuthProvider } from "./context/AuthContext";
import AdminRoute from "./Components/AdminRoute";
import AdminPage from "./Components/AdminPage";
import ForgotPassword from "./Components/Forgotpassword";
import VerifyEmail from "./Components/Verifyemail";
import ResetPassword from "./Components/Resetpassword";
import ChatAI from "./Components/ChatAI";

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Home></Home>}></Route>
          <Route
            path="/comics/:slug"
            element={<DetailPage></DetailPage>}
          ></Route>
          <Route path="/genre/:slug" element={<Gerne></Gerne>}></Route>
          <Route path="/trending/:slug" element={<Trending></Trending>}></Route>
          <Route path="/search" element={<Search></Search>}></Route>
          <Route path="/login" element={<Login></Login>}></Route>
          <Route path="/register" element={<Register></Register>}></Route>
          <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>}></Route>
          <Route path="/favorites" element={<PrivateRoute><Favorites /></PrivateRoute>}></Route>
          <Route path="/history" element={<PrivateRoute><History /></PrivateRoute>}></Route>
          <Route path="/admin" element={<AdminRoute><AdminPage /></AdminRoute>}></Route>
          <Route path="/forgot-password" element={<ForgotPassword></ForgotPassword>}></Route>
          <Route path="/verify-email" element={<VerifyEmail></VerifyEmail>}></Route>
          <Route path="/reset-password" element={<ResetPassword></ResetPassword>}></Route>
        </Routes>
        <ChatAI></ChatAI>
      </AuthProvider>
    </Router>
  );
}

export default App;
