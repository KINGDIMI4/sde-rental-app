
package com.ridego.backend.controller;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/contact")
public class ContactController {

 private final JdbcTemplate db;

 public ContactController(JdbcTemplate db) {
  this.db = db;
 }

 @PostMapping
 public Map<String, Object> send(@RequestBody Map<String, Object> b) {

  String name = req(b, "fullName");
  String email = req(b, "email").toLowerCase().trim();
  String subject = req(b, "subject");
  String message = req(b, "message");

  if (!email.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
   throw new ResponseStatusException(
           HttpStatus.BAD_REQUEST,
           "Enter a valid email address"
   );
  }

  db.update(
          "insert into contact_messages(full_name,email,subject,message_body,status) values(?,?,?,?,'NEW')",
          name, email, subject, message
  );

  return java.util.Map.of(
          "message",
          "Your message has been received"
  );
 }

 private String req(Map<String, Object> b, String k) {

  Object v = b.get(k);

  if (v == null || v.toString().isBlank()) {
   throw new ResponseStatusException(
           HttpStatus.BAD_REQUEST,
           k + " is required"
   );
  }

  return v.toString();
 }
}
