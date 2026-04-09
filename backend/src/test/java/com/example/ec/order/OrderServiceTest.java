package com.example.ec.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.example.ec.product.InsufficientStockException;
import com.example.ec.product.Product;
import com.example.ec.product.ProductRepository;
import java.math.BigDecimal;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class OrderServiceTest {
    @Autowired
    private OrderService orderService;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private OrderRepository orderRepository;

    @BeforeEach
    void setUp() {
        orderRepository.deleteAll();
        productRepository.deleteAll();
    }

    @Test
    void createOrderDeductsStockAndPersistsOrder() {
        Product product = productRepository.save(new Product(
                "Test Mug",
                "A mug for tests.",
                new BigDecimal("1200.00"),
                5,
                "https://example.com/mug.jpg"
        ));

        OrderResponse response = orderService.createOrder(new CreateOrderRequest(
                product.getId(),
                2,
                "Test User",
                "test@example.com",
                "Tokyo"
        ));

        Product updatedProduct = productRepository.findById(product.getId()).orElseThrow();
        assertThat(response.id()).isNotNull();
        assertThat(response.totalPrice()).isEqualByComparingTo("2400.00");
        assertThat(updatedProduct.getStock()).isEqualTo(3);
        assertThat(orderRepository.count()).isEqualTo(1);
    }

    @Test
    void createOrderRejectsWhenStockIsInsufficient() {
        Product product = productRepository.save(new Product(
                "Tiny Stock",
                "Only one left.",
                new BigDecimal("500.00"),
                1,
                "https://example.com/item.jpg"
        ));

        assertThatThrownBy(() -> orderService.createOrder(new CreateOrderRequest(
                product.getId(),
                2,
                "Test User",
                "test@example.com",
                "Tokyo"
        ))).isInstanceOf(InsufficientStockException.class);

        Product updatedProduct = productRepository.findById(product.getId()).orElseThrow();
        assertThat(updatedProduct.getStock()).isEqualTo(1);
        assertThat(orderRepository.count()).isZero();
    }
}
