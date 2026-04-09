package com.example.ec.order;

import com.example.ec.common.ResourceNotFoundException;
import com.example.ec.product.Product;
import com.example.ec.product.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderService {
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;

    public OrderService(ProductRepository productRepository, OrderRepository orderRepository) {
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
    }

    @Transactional
    public OrderResponse createOrder(CreateOrderRequest request) {
        Product product = productRepository.findByIdForUpdate(request.productId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + request.productId()));

        product.deductStock(request.quantity());
        CustomerOrder order = new CustomerOrder(
                product,
                request.quantity(),
                request.customerName(),
                request.customerEmail(),
                request.shippingAddress()
        );

        return OrderResponse.from(orderRepository.save(order));
    }
}
