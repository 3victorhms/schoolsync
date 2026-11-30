package br.cefetmg.schoolsync_api.config;

import java.util.List;

import org.springframework.context.annotation.Configuration;
import org.springframework.http.converter.HttpMessageConverter;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

// alguma dependência traz o jackson-dataformat-xml, e aí quem abre a API pelo navegador
// recebe XML, porque o navegador pede application/xml no Accept.
// a API só fala JSON, então o conversor de XML sai da lista
@Configuration
public class JsonConfig implements WebMvcConfigurer {

    @Override
    public void extendMessageConverters(List<HttpMessageConverter<?>> converters) {
        converters.removeIf(conversor -> conversor.getClass().getSimpleName().contains("Xml"));
    }
}
