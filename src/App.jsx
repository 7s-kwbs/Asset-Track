import React from "react";
import { BrowserRouter } from "react-router-dom";
import PageRoutes from "./routes/Routes";
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { AuthProvider } from "./context/AuthContext";
import ErrorBoundary from "./components/ErrorBoundary";

const App = () => {
  return (
    <>
      <BrowserRouter>
        <ErrorBoundary>
          <AuthProvider>
            <PageRoutes />
          </AuthProvider>
        </ErrorBoundary>
      </BrowserRouter>
      
      {/* ToastContainer should be outside BrowserRouter but inside the root fragment */}
      <ToastContainer
        position="top-right"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="colored"
      />
    </>
  );
};

export default App;