package careeros;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(OrdersController.class)
@ContextConfiguration(classes={OrdersController.class, OrderErrors.class})
@AutoConfigureMockMvc(addFilters=false)
class OrderMvcSliceTest {
    @Autowired MockMvc mock;
    @MockitoBean OrderService orders;

    @Test void conversionAndValidationRejectBeforeTheService() throws Exception {
        mock.perform(post("/orders").contentType("application/json").content("{\"sku\":"))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("malformed_json"));
        mock.perform(post("/orders").contentType("application/json").content("{\"sku\":\"PEN\",\"quantity\":0}"))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("invalid_request"));
        verifyNoInteractions(orders);
    }
}
