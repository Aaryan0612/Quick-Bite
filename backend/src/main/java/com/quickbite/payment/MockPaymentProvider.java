package com.quickbite.payment;

import com.quickbite.common.ApiException;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class MockPaymentProvider implements PaymentProvider {
    @Value("${app.payment.provider-mode}") private String mode;
    @Override
    public boolean verifiedSuccess(String demoOutcome) {
        if (!"mock".equalsIgnoreCase(mode)) throw ApiException.conflict("Only the mock payment provider is configured for this release.");
        if (demoOutcome == null || demoOutcome.isBlank()) return true;
        String outcome = demoOutcome.toUpperCase(Locale.ROOT);
        if (!outcome.equals("SUCCESS") && !outcome.equals("FAILED")) throw ApiException.badRequest("demoOutcome must be SUCCESS or FAILED.");
        return outcome.equals("SUCCESS");
    }
}
