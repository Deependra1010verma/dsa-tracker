package careeros;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.*;
import org.springframework.beans.factory.NoUniqueBeanDefinitionException;
import static org.junit.jupiter.api.Assertions.*;

class DispatchWiringTest {
    interface Dispatch {}
    @Configuration(proxyBeanMethods=false)
    static class Routes {
        @Bean @Profile("local") Dispatch fileSink(){return new Dispatch(){};}
        @Bean @Profile("prod") Dispatch queueSink(){return new Dispatch(){};}
    }
    @Test void twoActiveProfiles() {
        for(boolean both:new boolean[]{true,false}) {
            try(var ctx=new AnnotationConfigApplicationContext()){
                ctx.getEnvironment().setActiveProfiles(both?new String[]{"local","prod"}:new String[]{"prod"});
                ctx.register(Routes.class);
                ctx.refresh();
                if(both) assertEquals(2,assertThrows(NoUniqueBeanDefinitionException.class,
                    ()->ctx.getBean(Dispatch.class)).getNumberOfBeansFound());
                else assertSame(ctx.getBean("queueSink"),ctx.getBean(Dispatch.class));
            }
        }
    }
}
