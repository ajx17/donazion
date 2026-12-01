export const signOutRedirect = () => {
        const clientId = "3nc95kbmejk8mrh69bs7g7gu26";
        const logoutUri = window.location.origin;
        const cognitoDomain = "https://us-east-2wobuad2md.auth.us-east-2.amazoncognito.com";
        window.location.href = `${cognitoDomain}/logout?client_id=${clientId}&logout_uri=${encodeURIComponent(logoutUri)}`;
    }