const { createGraftConfig } = require("../graft-core");
const { AuthService: RawAuthService } = require("../../services/auth-service");

const GraftConfig = createGraftConfig("auth-service");

class AuthService {
  static register(name, email, password, role) {
    return GraftConfig.execute("AuthService", "register", [name, email, password, role], (...a) =>
      RawAuthService.register(...a)
    );
  }
  static login(email, password) {
    return GraftConfig.execute("AuthService", "login", [email, password], (...a) =>
      RawAuthService.login(...a)
    );
  }
  static verifySession(token) {
    return GraftConfig.execute("AuthService", "verifySession", [token], (...a) =>
      RawAuthService.verifySession(...a)
    );
  }
  static getUserById(userId) {
    return GraftConfig.execute("AuthService", "getUserById", [userId], (...a) =>
      RawAuthService.getUserById(...a)
    );
  }
  static listUsers() {
    return GraftConfig.execute("AuthService", "listUsers", [], () => RawAuthService.listUsers());
  }
  static logout(token) {
    return GraftConfig.execute("AuthService", "logout", [token], (...a) =>
      RawAuthService.logout(...a)
    );
  }
  static resetForTests() {
    return RawAuthService.resetForTests();
  }
}

module.exports = { GraftConfig, AuthService };
