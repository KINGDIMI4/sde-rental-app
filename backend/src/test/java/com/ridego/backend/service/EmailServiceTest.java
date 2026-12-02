
package com.ridego.backend.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class EmailServiceTest {

    @Mock
    private JavaMailSender mailSender;

    @InjectMocks
    private EmailService emailService;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(
                emailService,
                "senderEmail",
                "ridego.test@gmail.com"
        );
    }

    @Test
    void sendsBookingConfirmationEmail() {

        Map<String, Object> reservation = Map.of(
                "bookingReference", "RIDEGO-12345",
                "totalPrice", 250,
                "currency", "EUR",
                "days", 5
        );

        emailService.sendBookingConfirmation(
                "customer@example.com",
                "John",
                reservation
        );

        ArgumentCaptor<SimpleMailMessage> captor =
                ArgumentCaptor.forClass(SimpleMailMessage.class);

        verify(mailSender).send(captor.capture());

        SimpleMailMessage sentEmail = captor.getValue();

        assertEquals("customer@example.com", sentEmail.getTo()[0]);
        assertEquals("ridego.test@gmail.com", sentEmail.getFrom());
        assertEquals("RIDEGO - Booking Confirmation", sentEmail.getSubject());

        String message = sentEmail.getText();

        assertEquals(true, message.contains("John"));
        assertEquals(true, message.contains("RIDEGO-12345"));
        assertEquals(true, message.contains("250 EUR"));
        assertEquals(true, message.contains("5 days"));
    }
}
