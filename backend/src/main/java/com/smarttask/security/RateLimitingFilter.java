package com.smarttask.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class RateLimitingFilter extends OncePerRequestFilter {
    private static final int MAX_REQUESTS_PER_MINUTE = 120;
    private final Map<String, WindowCounter> counters = new ConcurrentHashMap<>();

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String path = request.getRequestURI();
        if (path.startsWith("/api/v1/auth/") || path.startsWith("/api/v1/ai/")) {
            String key = request.getRemoteAddr() + ":" + (path.startsWith("/api/v1/ai/") ? "ai" : "auth");
            long nowMin = Instant.now().getEpochSecond() / 60;
            WindowCounter counter = counters.compute(key, (k, v) ->
                    (v == null || v.minuteEpoch != nowMin) ? new WindowCounter(nowMin) : v);
            if (counter.count.incrementAndGet() > MAX_REQUESTS_PER_MINUTE) {
                response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
                response.setContentType("application/json");
                response.getWriter().write("{\"success\":false,\"message\":\"Rate limit exceeded. Try again shortly.\"}");
                return;
            }
        }
        chain.doFilter(request, response);
    }

    private static class WindowCounter {
        final long minuteEpoch;
        final AtomicInteger count = new AtomicInteger(0);
        WindowCounter(long minuteEpoch) { this.minuteEpoch = minuteEpoch; }
    }
}
