const dotenv = require("dotenv");
dotenv.config();
const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const User = require("../models/userSchema");
const Wallet = require("../models/walletSchema")

passport.use(
  new GoogleStrategy(
    {
      state: true,
      clientID: process.env.GOOGLE_CLIEND_ID,
      clientSecret: process.env.GOOGLE_CLIEND_SECRET,
      callbackURL: process.env.NODE_ENV ==='production' ? process.env.GOOGLE_AUTH_CALLBACK_URL:"/auth/google/callback",
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const existingUser = await User.findOne({ email: profile.emails[0].value });

        if (existingUser && (existingUser.isBlocked || existingUser.isAdmin || existingUser.googleId !== profile.id)) {
          // Email is registered but not with Google
          return done(null, false, { message: "Email already registered. Please log in using credentials." });
        }

        let user = await User.findOne({ googleId: profile.id });

        if (user) {
          // User exists, proceed
          return done(null, user.isBlocked || user.isAdmin ? false : user);
        } else if (!existingUser) {
          // New Google user, create and save
          user = new User({
            name: profile.displayName,
            email: profile.emails[0].value,
            googleId: profile.id,
          });
          await user.save();
          let wallet = await Wallet.findOne({ userId: user._id })
          if (!wallet) {
            wallet = new Wallet({
              userId: user._id,
              balance: 0
            })

            await wallet.save();
          }

          return done(null, user);
        }
      } catch (err) {
        return done(err, null);
      }
    }
  )
);


passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser((id, done) => {
  User.findById(id)
    .then((user) => done(null, user))
    .catch((err) => done(err, null));
});

module.exports = passport;


