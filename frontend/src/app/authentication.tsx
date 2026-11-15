'use client';

import React from "react";
import { AuthProvider } from "react-oidc-context";

// Amazon Cognito Settings and Config
const cognitoAuthConfig = {
  authority: "https://cognito-idp.us-east-2.amazonaws.com/us-east-2_WobuaD2Md",
  client_id: "3nc95kbmejk8mrh69bs7g7gu26",
  redirect_uri: "http://localhost:3000",
  response_type: "code",
  scope: "email openid",
};


export default function Authentication({ children }: { children : React.ReactNode }) {
    return <AuthProvider {...cognitoAuthConfig}>{children}</AuthProvider>
}