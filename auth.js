(function () {
    var authStatePromise = null;
    var signInBusy = false;

    function isConfigured() {
        return typeof firebaseConfig !== "undefined" &&
               firebaseConfig.apiKey &&
               firebaseConfig.apiKey.indexOf("PASTE_YOUR") === -1;
    }

    function siteRoot() {
        var root;
        try {
            root = new URL(window.SITE_PREFIX || "./", window.location.href);
        } catch (_) {
            root = new URL("./", window.location.href);
        }
        root.search = "";
        root.hash = "";
        if (!root.pathname.endsWith("/")) {
            root.pathname = root.pathname.replace(/[^/]*$/, "");
        }
        return root;
    }

    function safeRedirect(value) {
        if (typeof value !== "string" || !value.trim()) return null;
        value = value.trim();
        if (value.indexOf("\\") !== -1 || value.startsWith("//") || /[\u0000-\u001f]/.test(value)) return null;

        var base = siteRoot();
        var target;
        try {
            if (/^https?:\/\//i.test(value)) target = new URL(value);
            else if (value.startsWith("/")) target = new URL(value, base.origin);
            else target = new URL(value, base);
        } catch (_) {
            return null;
        }

        if (target.origin !== base.origin || !target.pathname.startsWith(base.pathname)) return null;
        try {
            if (decodeURIComponent(target.pathname).split("/").includes("..")) return null;
        } catch (_) {
            return null;
        }

        var relative = target.pathname.slice(base.pathname.length);
        if (!relative || relative.endsWith("/")) relative += "home.html";
        return relative + target.search + target.hash;
    }

    function currentTarget() {
        return safeRedirect(window.location.href) || "home.html";
    }

    function targetUrl(value) {
        return new URL(safeRedirect(value) || "home.html", siteRoot()).href;
    }

    function isSignInPage() {
        return (safeRedirect(window.location.href) || "").split(/[?#]/)[0].toLowerCase() === "signin.html";
    }

    function isPublicPage() {
        var page = (safeRedirect(window.location.href) || "").split(/[?#]/)[0].toLowerCase();
        return !page || page === "home.html" || page === "index.html" || page === "signin.html";
    }

    function initFirebase() {
        if (typeof firebase === "undefined" || !isConfigured()) return null;
        try {
            if (!firebase.apps || !firebase.apps.length) firebase.initializeApp(firebaseConfig);
            var auth = firebase.auth();
            if (!authStatePromise) {
                authStatePromise = new Promise(function (resolve) {
                    var unsubscribe = auth.onAuthStateChanged(function (user) {
                        if (unsubscribe) unsubscribe();
                        resolve(user || null);
                    });
                });
            }
            return auth;
        } catch (error) {
            console.error("Firebase authentication could not start.", error);
            return null;
        }
    }

    function allowedEmail(email) {
        var value = String(email || "").toLowerCase();
        var domain = String(typeof ALLOWED_EMAIL_DOMAIN === "string" ? ALLOWED_EMAIL_DOMAIN : "").toLowerCase();
        return !!domain && value.endsWith(domain);
    }

    function isAllowedUser(user) {
        if (!user || !user.email) return false;
        return allowedEmail(user.email) ||
               (typeof uapIsAdmin === "function" && uapIsAdmin(user.email));
    }

    function showError(message) {
        var el = document.getElementById("setupNotice");
        if (el) {
            el.textContent = "⚠️ " + message;
            el.style.display = "inline-block";
            return;
        }
        alert(message);
    }

    function showSignInReason() {
        var reason = new URLSearchParams(window.location.search).get("error");
        if (reason === "auth-unavailable") {
            showError("Google sign-in is unavailable right now. Check your internet connection and try again.");
        } else if (reason === "not-allowed") {
            showError("Please choose your UAP Google account to continue.");
        }
    }

    function redirectToSignIn(reason, returnTo) {
        var url = new URL("signin.html", siteRoot());
        var redirect = safeRedirect(returnTo || currentTarget());
        if (redirect) url.searchParams.set("redirect", redirect);
        if (reason) url.searchParams.set("error", reason);
        window.location.replace(url.href);
    }

    function getTarget() {
        var params = new URLSearchParams(window.location.search);
        var fromUrl = safeRedirect(params.get("redirect"));
        var fromSession = null;
        try { fromSession = safeRedirect(sessionStorage.getItem("uap-login-redirect")); } catch (_) {}
        try { sessionStorage.removeItem("uap-login-redirect"); } catch (_) {}
        return fromUrl || fromSession || "home.html";
    }

    function rememberRedirect(value) {
        var safe = safeRedirect(value);
        if (!safe) return;
        try { sessionStorage.setItem("uap-login-redirect", safe); } catch (_) {}
    }

    function validateAndRedirect(user) {
        var auth = initFirebase();
        if (!isAllowedUser(user)) {
            return Promise.resolve(auth ? auth.signOut() : null).catch(function () {}).then(function () {
                throw new Error("Use your UAP Google account to sign in.");
            });
        }
        window.location.replace(targetUrl(getTarget()));
        return Promise.resolve();
    }

    window.uapIsAllowedUser = isAllowedUser;

    window.uapGetAuthState = function () {
        var auth = initFirebase();
        if (!auth) return Promise.resolve(null);
        if (auth.currentUser) return Promise.resolve(auth.currentUser);
        return authStatePromise;
    };

    window.uapStartSignIn = function (target) {
        var safe = safeRedirect(target) || currentTarget();
        rememberRedirect(safe);
        redirectToSignIn(null, safe);
    };

    function setSignInButtonBusy(button, busy) {
        if (!button) return;
        button.disabled = !!busy;
        if (busy) button.setAttribute("aria-busy", "true");
        else button.removeAttribute("aria-busy");
    }

    function isMobileBrowser() {
        return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "") ||
               (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
    }

    window.uapSignIn = function () {
        if (signInBusy) return;
        var auth = initFirebase();
        if (!auth) {
            showError("Google sign-in could not load. Check your internet connection and try again.");
            return;
        }

        rememberRedirect(getTarget());
        var provider = new firebase.auth.GoogleAuthProvider();
        if (typeof ALLOWED_EMAIL_DOMAIN === "string" && ALLOWED_EMAIL_DOMAIN.startsWith("@")) {
            provider.setCustomParameters({ hd: ALLOWED_EMAIL_DOMAIN.slice(1) });
        }

        signInBusy = true;
        var button = document.querySelector('button[onclick="uapSignIn()"]');
        setSignInButtonBusy(button, true);

        auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL)
            .catch(function () {})
            .then(function () {
                if (isMobileBrowser()) return auth.signInWithRedirect(provider);
                return auth.signInWithPopup(provider);
            })
            .then(function (result) {
                if (result && result.user) return validateAndRedirect(result.user);
                return null;
            })
            .catch(function (error) {
                var canUseRedirect = error && [
                    "auth/popup-blocked",
                    "auth/operation-not-supported-in-this-environment",
                    "auth/web-storage-unsupported"
                ].indexOf(error.code) !== -1;
                if (!isMobileBrowser() && canUseRedirect) {
                    return auth.signInWithRedirect(provider).catch(function (redirectError) {
                        showError("Sign-in could not start. Please allow Google sign-in popups or try another browser.");
                        console.error("Firebase sign-in failed.", redirectError);
                    });
                }
                if (error && error.message && error.message.indexOf("Use your UAP Google account") === 0) {
                    showError(error.message);
                } else if (error && error.code === "auth/popup-closed-by-user") {
                    showError("Sign-in was cancelled. You can try again when ready.");
                } else {
                    showError("Sign-in failed. Check your connection and try again.");
                    console.error("Firebase sign-in failed.", error);
                }
            })
            .finally(function () {
                signInBusy = false;
                setSignInButtonBusy(button, false);
            });
    };

    window.uapSignOut = function () {
        var auth = initFirebase();
        if (auth) return auth.signOut();
        return Promise.resolve();
    };

    function updateNavUser(user) {
        var signinLink = document.querySelector(".signin-link");
        if (!signinLink || !isAllowedUser(user)) return;

        var name = user.displayName || user.email || "Student";
        var chip = document.createElement("span");
        chip.className = "user-chip";
        var avatar = document.createElement("span");
        avatar.className = "avatar";
        avatar.textContent = name.charAt(0).toUpperCase();
        var label = document.createElement("span");
        label.textContent = name.split(" ")[0];
        var signout = document.createElement("button");
        signout.type = "button";
        signout.textContent = "Sign out";
        chip.append(avatar, label, signout);
        signout.addEventListener("click", function () {
            window.uapSignOut().finally(function () {
                window.location.replace(targetUrl("home.html"));
            });
        });
        signinLink.replaceWith(chip);
    }

    function handleAuthorizedPage(auth) {
        auth.onAuthStateChanged(function (user) {
            if (!user) {
                redirectToSignIn(null, currentTarget());
                return;
            }
            if (!isAllowedUser(user)) {
                var target = currentTarget();
                auth.signOut().finally(function () { redirectToSignIn("not-allowed", target); });
                return;
            }
            document.documentElement.classList.remove("auth-pending");
            updateNavUser(user);
        }, function (error) {
            console.error("Firebase could not verify the current account.", error);
            redirectToSignIn("auth-unavailable", currentTarget());
        });
    }

    document.addEventListener("DOMContentLoaded", function () {
        var signInButton = document.querySelector('button[onclick="uapSignIn()"]');
        var auth = initFirebase();

        if (isSignInPage()) {
            showSignInReason();
            if (!auth) {
                showError("Google sign-in could not load. Check your internet connection and try again.");
                return;
            }
            setSignInButtonBusy(signInButton, false);
            if (auth.currentUser) {
                validateAndRedirect(auth.currentUser).catch(function (error) { showError(error.message); });
                return;
            }
            auth.getRedirectResult().then(function (result) {
                if (result && result.user) return validateAndRedirect(result.user);
                return window.uapGetAuthState().then(function (user) {
                    if (user) return validateAndRedirect(user);
                    return null;
                });
            }).catch(function (error) {
                if (error && error.code === "auth/no-auth-event") return;
                showError("Google sign-in did not finish. Please try again.");
                console.error("Firebase redirect sign-in failed.", error);
            });
            return;
        }

        if (isPublicPage()) {
            if (auth) auth.onAuthStateChanged(function (user) { if (user) updateNavUser(user); });
            return;
        }

        if (!auth) {
            redirectToSignIn("auth-unavailable", currentTarget());
            return;
        }
        handleAuthorizedPage(auth);
    });
})();
