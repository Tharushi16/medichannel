
package lk.medichannel.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;

import lk.medichannel.security.CurrentUser;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

 private final AuthService service;

 public AuthController(AuthService service) {
  this.service = service;
 }

 /**
  * Initializes the CSRF token cookie for browser requests.
  * The frontend calls this before its first state-changing request.
  */
 @GetMapping("/csrf")
 public ResponseEntity<Void> csrf(CsrfToken csrfToken) {

  // Accessing the token forces Spring Security to generate
  // and save the XSRF-TOKEN cookie.
  csrfToken.getToken();

  return ResponseEntity.noContent().build();
 }

 @PostMapping("/register")
 @ResponseStatus(HttpStatus.CREATED)
 public AuthDtos.LoginResponse register(
         @Valid @RequestBody AuthDtos.RegisterRequest request,
         HttpServletRequest http,
         HttpServletResponse response
 ) {
  return service.register(request, http, response);
 }

 @PostMapping("/login")
 public AuthDtos.LoginResponse login(
         @Valid @RequestBody AuthDtos.LoginRequest request,
         HttpServletRequest http,
         HttpServletResponse response
 ) {
  return service.login(request, http, response);
 }

 @PostMapping("/logout")
 @ResponseStatus(HttpStatus.NO_CONTENT)
 public void logout(
         @AuthenticationPrincipal CurrentUser user,
         HttpServletRequest request,
         HttpServletResponse response
 ) {
  service.logout(user, request, response);
 }

 @GetMapping("/me")
 public AuthDtos.UserResponse me(
         @AuthenticationPrincipal CurrentUser user
 ) {
  return service.me(user);
 }

 @GetMapping("/websocket-token")
 public AuthDtos.WebSocketTokenResponse websocketToken(
         @AuthenticationPrincipal CurrentUser user
 ) {
  return service.websocketToken(user);
 }

 @PostMapping("/change-password")
 @ResponseStatus(HttpStatus.NO_CONTENT)
 public void change(
         @AuthenticationPrincipal CurrentUser user,
         @Valid @RequestBody AuthDtos.ChangePasswordRequest request,
         HttpServletRequest http,
         HttpServletResponse response
 ) {
  service.changePassword(user, request, http, response);
 }
}
